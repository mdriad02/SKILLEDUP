// Public online application: /apply
const express = require('express');
const db = require('../lib/db');
const apps = require('../lib/applications');
const form = require('../lib/application-form');

const router = express.Router();

const courseList = () => db.list('courses').filter((c) => c.published);
const findCourse = (slug) => courseList().find((c) => c.slug === slug);
const courseInfo = (c) => ({ slug: c.slug, code: c.code, title: c.title, audience: c.audience, area: c.area, label: `${c.code} ${c.title}` });

function intakeOptions() {
  const out = ['As soon as possible'];
  const d = new Date(); d.setDate(1);
  for (let i = 0; i < 12; i++) {
    d.setMonth(d.getMonth() + (i ? 1 : 0));
    out.push(d.toLocaleString('en-AU', { month: 'long', year: 'numeric' }));
  }
  return out;
}

// Small per-instance limit on submissions from one IP (honeypot handles most bots).
const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  recent.set(ip, list);
  return list.length >= 6;
}

router.get('/apply', (req, res) => {
  const course = findCourse(String(req.query.course || ''));
  res.render('apply', {
    title: course ? `Apply — ${course.code} ${course.title}` : 'Apply online',
    description: 'Apply online for a nationally recognised course at Skilled Up Institute.',
    courses: courseList(),
    course: course || null,
    sections: course ? form.sectionsFor(courseInfo(course)) : [],
    documents: course ? form.documentsFor(courseInfo(course)) : [],
    acknowledgements: form.ACKNOWLEDGEMENTS,
    intakes: intakeOptions(),
    token: apps.newToken(),
    maxDocs: apps.MAX_DOCS,
  });
});

// Step 1 of uploading: ask for one signed upload target per file.
router.post('/apply/uploads', async (req, res) => {
  try {
    const slots = await apps.uploadSlots(String(req.body.token || ''), req.body.files);
    res.json({ ok: true, slots });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// Local development only: receive the file body (on Supabase the browser uploads straight to storage).
router.put('/apply/upload-local/:token/:file', express.raw({ type: '*/*', limit: apps.MAX_DOC_BYTES + 1024 }), (req, res) => {
  if (require('../lib/remote').ENABLED) return res.status(404).end();
  try {
    apps.saveLocalUpload(`${req.params.token}/${req.params.file}`, req.body);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

router.post('/apply', async (req, res, next) => {
  const wantsJson = req.is('application/json');
  const fail = (status, payload) => (wantsJson ? res.status(status).json({ ok: false, ...payload })
    : res.status(status).send(payload.error || 'Please check the form and try again.'));
  try {
    const b = req.body || {};
    if (b.website) return wantsJson ? res.json({ ok: true, redirect: '/apply/submitted' }) : res.redirect('/apply/submitted'); // honeypot
    if (tooMany(req.ip)) return fail(429, { error: 'Too many applications from this connection. Please call us instead.' });

    const course = findCourse(String(b.course || ''));
    if (!course) return fail(422, { errors: { course: 'Please choose a course' } });
    const info = courseInfo(course);
    const { answers, errors } = form.validate(info, b);

    const acks = [].concat(b.acknowledgements || []).map(Number);
    if (form.ACKNOWLEDGEMENTS.some((_, i) => !acks.includes(i))) errors.acknowledgements = 'Please tick every statement';
    const signatureName = String(b.signatureName || '').trim().slice(0, 120);
    if (signatureName.length < 3) errors.signatureName = 'Type your full name to sign';
    const signatureImage = typeof b.signatureImage === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(b.signatureImage) && b.signatureImage.length < 400000
      ? b.signatureImage : '';
    const option = (course.options || []).map((o) => o.name).includes(b.studyOption) ? b.studyOption : '';
    const intake = intakeOptions().includes(b.intake) ? b.intake : '';
    if (!intake) errors.intake = 'Please choose a preferred start';
    if ((course.options || []).length > 1 && !option) errors.studyOption = 'Please choose how you want to study';
    if (Object.keys(errors).length) return fail(422, { errors });

    let docs = [];
    try { docs = typeof b.documents === 'string' ? JSON.parse(b.documents || '[]') : (b.documents || []); } catch { docs = []; }
    const documents = await apps.verifyUploads(String(b.token || ''), docs);

    recent.get(req.ip).push(Date.now());
    const created = await apps.create({
      applicantName: `${answers.givenName} ${answers.familyName}`.trim(),
      applicant: { email: answers.email, mobile: answers.mobile },
      course: { ...info, option, intake },
      answers,
      acknowledgements: form.ACKNOWLEDGEMENTS,
      signature: { name: signatureName, image: signatureImage, signedAt: new Date().toISOString(), ip: req.ip },
      documents,
      formVersion: '2026.11',
    });
    const redirect = `/apply/submitted?ref=${encodeURIComponent(created.reference)}`;
    return wantsJson ? res.json({ ok: true, reference: created.reference, redirect }) : res.redirect(redirect);
  } catch (e) {
    console.error(e);
    return fail(500, { error: 'Sorry — we could not submit your application. Please try again or call us.' });
  }
});

router.get('/apply/submitted', (req, res) => {
  const ref = /^SU-\d{4}-[A-Z2-9]{6}$/.test(String(req.query.ref || '')) ? req.query.ref : '';
  res.render('apply-submitted', { title: 'Application received', reference: ref });
});

module.exports = router;
