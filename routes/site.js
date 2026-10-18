const express = require('express');
const db = require('../lib/db');

const router = express.Router();

const published = () => db.list('courses').filter((c) => c.published);

router.get('/', (req, res) => {
  const courses = published();
  res.render('home', {
    title: null,
    featured: courses.filter((c) => c.featured).slice(0, 6),
    counts: Object.fromEntries(res.locals.areas.map((a) => [a.key, courses.filter((c) => c.area === a.key).length])),
    total: courses.length,
    testimonials: db.list('testimonials').filter((t) => t.published !== false),
  });
});

router.get('/courses', (req, res) => {
  const { audience = '', area = '', q = '' } = req.query;
  const needle = String(q).trim().toLowerCase();
  const courses = published().filter((c) =>
    (!audience || c.audience === audience) &&
    (!area || c.area === area) &&
    (!needle || `${c.code} ${c.title} ${c.summary}`.toLowerCase().includes(needle)));
  res.render('courses', { title: 'Courses', courses, audience, area, q });
});

router.get('/courses/:slug', (req, res, next) => {
  const course = published().find((c) => c.slug === req.params.slug);
  if (!course) return next();
  const related = published().filter((c) => c.area === course.area && c.id !== course.id).slice(0, 3);
  res.render('course', { title: `${course.code} ${course.title}`, course, related, sent: req.query.sent === '1' });
});

router.get('/student-info', (req, res) => {
  const docs = db.list('documents');
  const groups = {};
  docs.forEach((d) => { (groups[d.category] = groups[d.category] || []).push(d); });
  res.render('student-info', { title: 'Student Information', groups });
});

router.get('/contact', (req, res) => {
  res.render('contact', { title: 'Contact us', sent: req.query.sent === '1', course: req.query.course || '' });
});

router.post('/enquire', (req, res) => {
  const { name = '', email = '', phone = '', course = '', message = '', website = '', back = '/contact' } = req.body;
  const safeBack = /^\/[a-z0-9\-/]*$/i.test(back) ? back : '/contact';
  // `website` is a hidden honeypot field; bots fill it, people don't.
  if (!website && name.trim() && /.+@.+\..+/.test(email)) {
    db.insert('enquiries', {
      name: name.trim().slice(0, 120), email: email.trim().slice(0, 160), phone: phone.trim().slice(0, 40),
      course: course.trim().slice(0, 160), message: message.trim().slice(0, 4000), read: false,
    });
  }
  res.redirect(`${safeBack}?sent=1#enquire`);
});

router.get('/:slug', (req, res, next) => {
  const page = db.findBy('pages', 'slug', req.params.slug);
  if (!page || !page.published) return next();
  res.render('page', { title: page.title, page });
});

module.exports = router;
