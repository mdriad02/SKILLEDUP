// Uploaded files: Supabase Storage (public "uploads" bucket) when configured, else UPLOAD_DIR.
// Multer keeps files in memory; this module decides where they go.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const remote = require('./remote');

const IMAGE = /\.(png|jpe?g|webp|gif|svg)$/i;

function fileName(original) {
  const ext = path.extname(original).toLowerCase().replace(/[^.a-z0-9]/g, '');
  return `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
}

function publicUrl(name) {
  return remote.supabase().storage.from(remote.BUCKET).getPublicUrl(name).data.publicUrl;
}

// Saves a multer file and returns the URL to store in content.
async function save(file) {
  const name = fileName(file.originalname);
  if (remote.ENABLED) {
    const { error } = await remote.supabase().storage.from(remote.BUCKET)
      .upload(name, file.buffer, { contentType: file.mimetype, cacheControl: '31536000', upsert: false });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    return publicUrl(name);
  }
  const { UPLOAD_DIR } = require('./paths');
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

async function list() {
  if (remote.ENABLED) {
    const { data, error } = await remote.supabase().storage.from(remote.BUCKET)
      .list('', { limit: 1000, sortBy: { column: 'name', order: 'desc' } });
    if (error) throw new Error(`Could not list uploads: ${error.message}`);
    return data.filter((f) => f.id && !f.name.startsWith('.')).map((f) => ({
      name: f.name, url: publicUrl(f.name), size: (f.metadata && f.metadata.size) || 0, image: IMAGE.test(f.name),
    }));
  }
  const { UPLOAD_DIR } = require('./paths');
  return fs.readdirSync(UPLOAD_DIR).filter((f) => !f.startsWith('.'))
    .map((f) => ({ name: f, url: `/uploads/${f}`, size: fs.statSync(path.join(UPLOAD_DIR, f)).size, image: IMAGE.test(f) }))
    .sort((a, b) => b.name.localeCompare(a.name));
}

async function remove(name) {
  const safe = path.basename(name);
  if (remote.ENABLED) {
    const { error } = await remote.supabase().storage.from(remote.BUCKET).remove([safe]);
    if (error) throw new Error(`Could not delete file: ${error.message}`);
    return;
  }
  const p = path.join(require('./paths').UPLOAD_DIR, safe);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

module.exports = { save, list, remove };
