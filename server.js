const express = require('express');
const path = require('path');
const db = require('./lib/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Render's proxy: real client IPs for login throttling
app.locals.icon = require('./lib/icons');
app.locals.areaName = (key) => (db.load().areas.find((a) => a.key === key) || {}).name || key;
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(require('./lib/paths').UPLOAD_DIR, { maxAge: '1d' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

// Shared view locals for every request
app.use((req, res, next) => {
  const data = db.load();
  res.locals.site = data.settings;
  res.locals.areas = data.areas;
  res.locals.navPages = data.pages.filter((p) => p.published);
  res.locals.navCourses = data.courses.filter((c) => c.published);
  res.locals.path = req.path;
  res.locals.flash = req.query.msg || '';
  next();
});

app.use('/', require('./routes/site'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('404', { title: 'Page not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Something went wrong. Please try again.');
});

db.load();
app.listen(PORT, () => console.log(`Skilled Up running at http://localhost:${PORT}  (admin: /admin)`));
