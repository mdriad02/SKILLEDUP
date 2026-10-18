// Where local content lives: ./data and ./public/uploads by default.
// Set DATA_DIR to a persistent disk (e.g. /var/data on Render) to keep the database,
// session secret and uploads together. Not used when content is stored in Supabase.
const fs = require('fs');
const path = require('path');
const remote = require('./remote');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, 'data');
const UPLOAD_DIR = process.env.DATA_DIR ? path.join(DATA_DIR, 'uploads') : path.join(ROOT, 'public', 'uploads');

// Serverless filesystems are read-only, so only create folders when storing locally.
if (!remote.ENABLED) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

module.exports = { DATA_DIR, UPLOAD_DIR };
