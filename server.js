const express = require('express');
const path = require('path');
const db = require('./lib/db');
const remote = require('./lib/remote');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
app.set('trust proxy', 1); // behind a hosting proxy: real client IPs for login throttling
app.locals.icon = require('./lib/icons');
// Cache-busting: /css/site.css?v=<hash> changes whenever the file's content changes
app.locals.asset = (() => {
  const crypto = require('crypto');
  const fs = require('fs');
  const cache = {};
  const prod = process.env.NODE_ENV === 'production';
  return (p) => {
    if (!cache[p] || !prod) {
      try { cache[p] = crypto.createHash('md5').update(fs.readFileSync(path.join(__dirname, 'public', p))).digest('hex').slice(0, 10); }
      catch { cache[p] = 'dev'; }
    }
    return `${p}?v=${cache[p]}`;
  };
})();
app.locals.areaName = (key) => (db.load().areas.find((a) => a.key === key) || {}).name || key;
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
if (!remote.ENABLED) app.use('/uploads', express.static(require('./lib/paths').UPLOAD_DIR, { maxAge: '1d' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

// Setup check: which settings are present (never their values) and whether content loads.
app.get('/healthz', async (req, res) => {
  const report = {
    host: process.env.VERCEL ? 'vercel' : 'server',
    storage: remote.ENABLED ? 'supabase' : 'local files',
    env: {
      SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      ADMIN_PASSWORD: Boolean(process.env.ADMIN_PASSWORD),
    },
  };
  try {
    if (process.env.VERCEL && !remote.ENABLED) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Vercel (then redeploy).');
    const data = await db.ready({ fresh: true });
    let applications = 'ready';
    try { await require('./lib/applications').countNew(); await require('./lib/applications').list(); } catch (e) { applications = 'not set up: ' + e.message; }
    res.json({ ok: true, ...report, courses: data.courses.length, applications });
  } catch (err) {
    res.status(500).json({ ok: false, ...report, error: err.message });
  }
});

// Load content for this request (admin always gets the latest copy), and make sure any
// pending writes are saved before we respond — serverless functions may stop right after.
app.use((req, res, next) => {
  for (const method of ['redirect', 'render']) {
    const original = res[method].bind(res);
    res[method] = (...args) => db.flush().then(() => original(...args), next);
  }
  // Anything that writes (POST) or is admin always works on the latest copy, so a save on one
  // serverless instance can't overwrite a newer change made on another.
  db.ready({ fresh: req.method !== 'GET' || req.path.startsWith('/admin') }).then((data) => {
    res.locals.site = data.settings;
    res.locals.areas = data.areas;
    res.locals.navPages = data.pages.filter((p) => p.published);
    res.locals.navCourses = data.courses.filter((c) => c.published);
    res.locals.path = req.path;
    res.locals.flash = req.query.msg || '';
    next();
  }, next);
});

app.use('/', require('./routes/apply'));
app.use('/', require('./routes/site'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('404', { title: 'Page not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return;
  res.status(500).type('text').send('Something went wrong. Please try again.');
});

module.exports = app;

// Run a server when started directly (npm start). On Vercel, api/index.js imports the app instead.
if (require.main === module) {
  app.listen(PORT, () => console.log(`Skilled Up running at http://localhost:${PORT}  (admin: /admin)` +
    (remote.ENABLED ? '  [content: Supabase]' : '  [content: local files]')));
}
