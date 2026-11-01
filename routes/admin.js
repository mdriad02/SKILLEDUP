const express = require('express');
const multer = require('multer');
const db = require('../lib/db');
const auth = require('../lib/auth');
const uploads = require('../lib/uploads');
const remote = require('../lib/remote');

const router = express.Router();

// Vercel caps request bodies at 4.5 MB, so serverless uploads are limited to 4 MB.
const MAX_MB = remote.ENABLED ? 4 : 15;
const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(png|jpe?g|webp|gif|svg|pdf|docx?|xlsx?|pptx?|mp4|webm)$/i.test(file.originalname);
    cb(ok ? null : new Error('Unsupported file type'), ok);
  },
});
// Parse multipart fields, then store each file (local folder or Supabase) and record its URL.
const upload = {
  fields: (spec) => [multerUpload.fields(spec), (req, res, next) => {
    const files = Object.values(req.files || {}).flat();
    Promise.all(files.map(async (f) => { f.url = await uploads.save(f); })).then(() => next(), next);
  }],
};
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- helpers ----------
const lines = (s) => String(s || '').split('\n').map((l) => l.trim()).filter(Boolean);
const bool = (v) => v === 'on' || v === 'true' || v === '1';
const uploaded = (req, field) => {
  const f = (req.files || {})[field];
  return f && f[0] ? f[0].url : null;
};
const back = (res, to, msg) => res.redirect(`${to}${to.includes('?') ? '&' : '?'}msg=${encodeURIComponent(msg)}`);

function parseUnits(text) {
  return lines(text).map((l) => {
    const [code = '', title = '', type = 'Core'] = l.split('|').map((s) => s.trim());
    return { code, title, type: type || 'Core' };
  }).filter((u) => u.code || u.title);
}
function parseOptions(text) {
  // One option per line: Name | Duration | Delivery | Placement | Total | Breakdown
  return lines(text).map((l) => {
    const [name, duration, delivery, placement, total, breakdown] = l.split('|').map((s) => (s || '').trim());
    return { name, duration, delivery, placement, total, breakdown };
  }).filter((o) => o.name);
}

// ---------- auth ----------
router.use((req, res, next) => {
  res.locals.unread = db.list('enquiries').filter((e) => !e.read).length;
  const session = auth.read(req);
  const user = session && db.getById('users', session.u);
  if (user && (user.sessionVersion || 0) === session.v) req.user = res.locals.user = user;
  if (req.path === '/login') return next();
  if (!req.user) return res.redirect('/admin/login');
  if (req.user.mustChangePassword && !req.path.startsWith('/account') && req.path !== '/logout') {
    return back(res, '/admin/account', 'Please set a new password before continuing.');
  }
  next();
});

router.get('/login', (req, res) => {
  if (req.user) return res.redirect('/admin');
  res.render('admin/login', { title: 'Sign in', error: '' });
});

router.post('/login', (req, res) => {
  const ip = req.ip;
  if (auth.throttled(ip)) return res.status(429).render('admin/login', { title: 'Sign in', error: 'Too many attempts. Try again in 15 minutes.' });
  const user = db.findBy('users', 'username', String(req.body.username || '').trim().toLowerCase());
  if (!user || !auth.verifyPassword(String(req.body.password || ''), user.passwordHash)) {
    auth.recordFailure(ip);
    return res.status(401).render('admin/login', { title: 'Sign in', error: 'Incorrect username or password.' });
  }
  auth.resetFailures(ip);
  db.update('users', user.id, { lastLogin: new Date().toISOString() });
  auth.issue(res, user);
  res.redirect('/admin');
});

router.post('/logout', (req, res) => { auth.clear(res); res.redirect('/admin/login'); });

// ---------- dashboard ----------
router.get('/', (req, res) => {
  const data = db.load();
  res.render('admin/dashboard', {
    title: 'Dashboard',
    stats: {
      courses: data.courses.length,
      published: data.courses.filter((c) => c.published).length,
      pages: data.pages.length,
      enquiries: data.enquiries.length,
      documents: data.documents.length,
    },
    recent: [...data.enquiries].reverse().slice(0, 6),
  });
});

// ---------- courses ----------
router.get('/courses', (req, res) => {
  res.render('admin/courses', { title: 'Courses', courses: db.list('courses') });
});
router.get('/courses/new', (req, res) => {
  res.render('admin/course-form', { title: 'New course', course: { published: true, units: [], options: [], outcomes: [], careers: [], entry: [] } });
});
router.get('/courses/:id', (req, res, next) => {
  const course = db.getById('courses', req.params.id);
  if (!course) return next();
  res.render('admin/course-form', { title: `Edit ${course.code}`, course });
});

function courseFromBody(req, existing = {}) {
  const b = req.body;
  const out = {
    code: b.code.trim(), title: b.title.trim(), area: b.area, audience: b.audience,
    cricos: b.cricos.trim(), duration: b.duration.trim(), delivery: b.delivery.trim(), intake: b.intake.trim(),
    fees: b.fees.trim(), theoryLocation: b.theoryLocation.trim(), practicalLocation: b.practicalLocation.trim(),
    summary: b.summary.trim(), overview: b.overview || '', notes: b.notes.trim(), unitsSummary: b.unitsSummary.trim(),
    outcomes: lines(b.outcomes), careers: lines(b.careers), entry: lines(b.entry),
    units: parseUnits(b.units), options: parseOptions(b.options),
    featured: bool(b.featured), published: bool(b.published),
    slug: db.slugify(b.slug || `${b.code} ${b.title}`),
  };
  const img = uploaded(req, 'image');
  if (img) out.image = img;
  else if (bool(b.removeImage)) out.image = '';
  if (db.list('courses').some((c) => c.slug === out.slug && c.id !== existing.id)) out.slug += '-' + db.id().slice(0, 4);
  return out;
}

const courseUpload = upload.fields([{ name: 'image', maxCount: 1 }]);
router.post('/courses', courseUpload, (req, res) => {
  const row = db.insert('courses', courseFromBody(req));
  back(res, `/admin/courses/${row.id}`, 'Course created.');
});
router.post('/courses/:id', courseUpload, (req, res, next) => {
  const existing = db.getById('courses', req.params.id);
  if (!existing) return next();
  db.update('courses', existing.id, courseFromBody(req, existing));
  back(res, `/admin/courses/${existing.id}`, 'Course saved.');
});
router.post('/courses/:id/delete', (req, res) => { db.remove('courses', req.params.id); back(res, '/admin/courses', 'Course deleted.'); });
router.post('/courses/:id/move/:dir', (req, res) => { db.move('courses', req.params.id, req.params.dir); res.redirect('/admin/courses'); });
router.post('/courses/:id/duplicate', (req, res, next) => {
  const c = db.getById('courses', req.params.id);
  if (!c) return next();
  const { id, createdAt, updatedAt, ...rest } = c;
  const row = db.insert('courses', { ...JSON.parse(JSON.stringify(rest)), title: `${c.title} (copy)`, slug: `${c.slug}-copy-${db.id().slice(0, 4)}`, published: false });
  back(res, `/admin/courses/${row.id}`, 'Course duplicated (unpublished).');
});

// ---------- course areas ----------
router.get('/areas', (req, res) => res.render('admin/areas', { title: 'Course areas' }));
router.post('/areas', (req, res) => {
  const data = db.load();
  const keys = [].concat(req.body.key || []);
  const names = [].concat(req.body.name || []);
  const blurbs = [].concat(req.body.blurb || []);
  const icons = [].concat(req.body.icon || []);
  const next = keys.map((k, i) => ({ key: db.slugify(k || names[i]), name: (names[i] || '').trim(), blurb: (blurbs[i] || '').trim(), icon: icons[i] || 'book' }))
    .filter((a) => a.key && a.name);
  if (req.body.newName && req.body.newName.trim()) {
    next.push({ key: db.slugify(req.body.newName), name: req.body.newName.trim(), blurb: (req.body.newBlurb || '').trim(), icon: req.body.newIcon || 'book' });
  }
  data.areas = next;
  db.save();
  back(res, '/admin/areas', 'Course areas saved.');
});

// ---------- pages ----------
router.get('/pages', (req, res) => res.render('admin/pages', { title: 'Pages', pages: db.list('pages') }));
router.get('/pages/new', (req, res) => res.render('admin/page-form', { title: 'New page', page: { published: true, group: 'about' } }));
router.get('/pages/:id', (req, res, next) => {
  const page = db.getById('pages', req.params.id);
  if (!page) return next();
  res.render('admin/page-form', { title: `Edit ${page.title}`, page });
});
const RESERVED = ['admin', 'courses', 'contact', 'student-info', 'enquire', 'uploads', 'css', 'js'];
function pageFromBody(req, existing = {}) {
  const b = req.body;
  let slug = db.slugify(b.slug || b.title);
  if (RESERVED.includes(slug)) slug += '-page';
  if (db.list('pages').some((p) => p.slug === slug && p.id !== existing.id)) slug += '-' + db.id().slice(0, 4);
  return { title: b.title.trim(), slug, intro: (b.intro || '').trim(), body: b.body || '', group: b.group || '', published: bool(b.published) };
}
router.post('/pages', (req, res) => { const p = db.insert('pages', pageFromBody(req)); back(res, `/admin/pages/${p.id}`, 'Page created.'); });
router.post('/pages/:id', (req, res, next) => {
  const p = db.getById('pages', req.params.id);
  if (!p) return next();
  db.update('pages', p.id, pageFromBody(req, p));
  back(res, `/admin/pages/${p.id}`, 'Page saved.');
});
router.post('/pages/:id/delete', (req, res) => { db.remove('pages', req.params.id); back(res, '/admin/pages', 'Page deleted.'); });
router.post('/pages/:id/move/:dir', (req, res) => { db.move('pages', req.params.id, req.params.dir); res.redirect('/admin/pages'); });

// ---------- documents ----------
router.get('/documents', (req, res) => res.render('admin/documents', { title: 'Documents & links', documents: db.list('documents') }));
router.post('/documents', upload.fields([{ name: 'file', maxCount: 1 }]), (req, res) => {
  const url = uploaded(req, 'file') || (req.body.url || '').trim();
  if (!req.body.title || !url) return back(res, '/admin/documents', 'A title and either a file or a link are required.');
  db.insert('documents', { title: req.body.title.trim(), category: (req.body.category || 'General').trim(), url });
  back(res, '/admin/documents', 'Document added.');
});
router.post('/documents/:id', upload.fields([{ name: 'file', maxCount: 1 }]), (req, res) => {
  const patch = { title: req.body.title.trim(), category: (req.body.category || 'General').trim(), url: uploaded(req, 'file') || req.body.url.trim() };
  db.update('documents', req.params.id, patch);
  back(res, '/admin/documents', 'Document saved.');
});
router.post('/documents/:id/delete', (req, res) => { db.remove('documents', req.params.id); back(res, '/admin/documents', 'Document removed.'); });
router.post('/documents/:id/move/:dir', (req, res) => { db.move('documents', req.params.id, req.params.dir); res.redirect('/admin/documents'); });

// ---------- testimonials ----------
router.get('/testimonials', (req, res) => res.render('admin/testimonials', { title: 'Testimonials', testimonials: db.list('testimonials') }));
router.post('/testimonials', (req, res) => {
  const b = req.body;
  if (!b.name || !b.text) return back(res, '/admin/testimonials', 'Name and review text are required.');
  db.insert('testimonials', { name: b.name.trim(), course: (b.course || '').trim(), text: b.text.trim(), rating: Math.min(5, Math.max(1, +b.rating || 5)), link: (b.link || '').trim(), published: true });
  back(res, '/admin/testimonials', 'Testimonial added.');
});
router.post('/testimonials/:id', (req, res) => {
  const b = req.body;
  db.update('testimonials', req.params.id, { name: b.name.trim(), course: (b.course || '').trim(), text: b.text.trim(), rating: Math.min(5, Math.max(1, +b.rating || 5)), link: (b.link || '').trim(), published: bool(b.published) });
  back(res, '/admin/testimonials', 'Testimonial saved.');
});
router.post('/testimonials/:id/delete', (req, res) => { db.remove('testimonials', req.params.id); back(res, '/admin/testimonials', 'Testimonial removed.'); });

// ---------- enquiries ----------
router.get('/enquiries', (req, res) => {
  res.render('admin/enquiries', { title: 'Enquiries', enquiries: [...db.list('enquiries')].reverse() });
});
router.post('/enquiries/:id/toggle', (req, res) => {
  const e = db.getById('enquiries', req.params.id);
  if (e) db.update('enquiries', e.id, { read: !e.read });
  res.redirect('/admin/enquiries');
});
router.post('/enquiries/:id/delete', (req, res) => { db.remove('enquiries', req.params.id); back(res, '/admin/enquiries', 'Enquiry deleted.'); });
router.get('/enquiries.csv', (req, res) => {
  const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
  const rows = db.list('enquiries').map((e) => [e.createdAt, e.name, e.email, e.phone, e.course, e.message, e.read ? 'read' : 'new'].map(esc).join(','));
  res.type('text/csv').attachment('enquiries.csv').send(['date,name,email,phone,course,message,status', ...rows].join('\n'));
});

// ---------- settings ----------
router.get('/settings', (req, res) => res.render('admin/settings', { title: 'Site settings', maxMb: MAX_MB }));
const SETTINGS_FIELDS = ['siteName', 'shortName', 'announcement', 'heroEyebrow', 'heroTitle', 'heroSubtitle', 'phone', 'email', 'address', 'mapQuery',
  'rtoNumber', 'cricosCode', 'yearsExperience', 'moodleUrl', 'portalUrl', 'facebook', 'instagram', 'linkedin', 'acknowledgement', 'inclusion'];
router.post('/settings', upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'heroImage', maxCount: 1 }, { name: 'heroVideoFile', maxCount: 1 }]), (req, res) => {
  const b = req.body;
  const patch = Object.fromEntries(SETTINGS_FIELDS.map((f) => [f, (b[f] || '').trim()]));
  const logo = uploaded(req, 'logo');
  const hero = uploaded(req, 'heroImage');
  const video = uploaded(req, 'heroVideoFile');
  if (logo) patch.logo = logo; else if (bool(b.removeLogo)) patch.logo = '';
  if (hero) patch.heroImage = hero; else if (bool(b.removeHero)) patch.heroImage = '';
  // Hero video: a new upload wins, then "turn off", then whatever is in the URL box ('' = no video)
  patch.heroVideo = video || (bool(b.removeHeroVideo) ? '' : (b.heroVideo || '').trim());
  patch.contacts = [].concat(b.contactRole || []).map((role, i) => ({ role: role.trim(), email: ([].concat(b.contactEmail || [])[i] || '').trim() })).filter((c) => c.role && c.email);
  patch.campuses = [].concat(b.campusName || []).map((name, i) => ({
    name: name.trim(), address: ([].concat(b.campusAddress || [])[i] || '').trim(), phone: ([].concat(b.campusPhone || [])[i] || '').trim(),
  })).filter((c) => c.name);
  db.updateSettings(patch);
  back(res, '/admin/settings', 'Settings saved.');
});

// ---------- media ----------
router.get('/media', wrap(async (req, res) => {
  res.render('admin/media', { title: 'Media library', files: await uploads.list(), maxMb: MAX_MB });
}));
router.post('/media', upload.fields([{ name: 'file', maxCount: 10 }]), (req, res) => back(res, '/admin/media', 'Upload complete.'));
router.post('/media/:name/delete', wrap(async (req, res) => {
  await uploads.remove(req.params.name);
  back(res, '/admin/media', 'File deleted.');
}));

// ---------- account & users ----------
router.get('/account', (req, res) => res.render('admin/account', { title: 'Account & users', users: db.list('users') }));
router.post('/account/password', (req, res) => {
  const { current = '', next = '', confirm = '' } = req.body;
  if (!auth.verifyPassword(current, req.user.passwordHash)) return back(res, '/admin/account', 'Current password is incorrect.');
  if (next.length < 10) return back(res, '/admin/account', 'New password must be at least 10 characters.');
  if (next !== confirm) return back(res, '/admin/account', 'New passwords do not match.');
  const updated = db.update('users', req.user.id, { passwordHash: auth.hashPassword(next), mustChangePassword: false, sessionVersion: (req.user.sessionVersion || 0) + 1 });
  auth.issue(res, updated);
  back(res, '/admin', 'Password updated.');
});
router.post('/account/users', (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return back(res, '/admin/account', 'Username must be 3–32 letters, numbers, dots or dashes.');
  if (db.findBy('users', 'username', username)) return back(res, '/admin/account', 'That username already exists.');
  if (password.length < 10) return back(res, '/admin/account', 'Password must be at least 10 characters.');
  db.insert('users', { username, name: (req.body.name || username).trim(), passwordHash: auth.hashPassword(password), mustChangePassword: true });
  back(res, '/admin/account', `User ${username} created. They will be asked to change the password on first sign-in.`);
});
router.post('/account/users/:id/delete', (req, res) => {
  if (req.params.id === req.user.id) return back(res, '/admin/account', 'You cannot delete your own account.');
  db.remove('users', req.params.id);
  back(res, '/admin/account', 'User removed.');
});

// Upload errors (bad type / too large) surface as a friendly message
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || /Unsupported file type|Upload failed/.test(err.message)) {
    return back(res, req.get('referer') ? new URL(req.get('referer')).pathname : '/admin', `Upload failed: ${err.message}`);
  }
  next(err);
});

module.exports = router;
