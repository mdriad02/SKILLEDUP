// Student applications. Kept apart from site content because they hold personal data:
// - Supabase: `applications` table (RLS on, no policies) + private `application-files` bucket.
// - Local:    data/applications.json + data/application-files/ (never publicly served).
// Documents are uploaded straight from the browser to storage (signed upload URLs), so large
// files don't pass through the serverless function (Vercel caps request bodies at 4.5 MB).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const remote = require('./remote');

const TABLE = 'applications';
const BUCKET = 'application-files';
const STATUSES = ['New', 'In review', 'Awaiting documents', 'Offer sent', 'Accepted', 'Enrolled', 'Not proceeding', 'Withdrawn'];
const OPEN = ['New', 'In review', 'Awaiting documents', 'Offer sent', 'Accepted'];
const DOC_TYPES = /^(application\/pdf|image\/(jpeg|png|heic|heif|webp))$/;
const DOC_EXT = /\.(pdf|jpe?g|png|heic|heif|webp)$/i;
const MAX_DOC_BYTES = 10 * 1024 * 1024;
const MAX_DOCS = 12;

// ---------- local paths ----------
const dataDir = () => require('./paths').DATA_DIR;
const localFile = () => path.join(dataDir(), 'applications.json');
const localDocs = () => path.join(dataDir(), 'application-files');
function readLocal() {
  try { return JSON.parse(fs.readFileSync(localFile(), 'utf8')); } catch { return []; }
}
function writeLocal(rows) {
  const tmp = localFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
  fs.renameSync(tmp, localFile());
}

// ---------- helpers ----------
// Unambiguous alphabet (no 0/O/1/I) for references staff read out over the phone.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newReference() {
  const bytes = crypto.randomBytes(6);
  return `SU-${new Date().getFullYear()}-${[...bytes].map((b) => ALPHA[b % ALPHA.length]).join('')}`;
}
const newToken = () => crypto.randomBytes(12).toString('hex');
const sb = () => remote.supabase();
const summary = (row) => ({
  id: row.id, reference: row.reference, status: row.status, name: row.name, email: row.email,
  course: row.course && typeof row.course === 'object' ? row.course.label : row.course, assignedTo: row.assigned_to || row.assignedTo || '', createdAt: row.created_at || row.createdAt,
  updatedAt: row.updated_at || row.updatedAt,
});
const toRecord = (row) => (remote.ENABLED
  ? { ...row.data, id: row.id, reference: row.reference, status: row.status, assignedTo: row.assigned_to || '', createdAt: row.created_at, updatedAt: row.updated_at }
  : row);

// ---------- queries ----------
async function list() {
  if (remote.ENABLED) {
    const { data, error } = await sb().from(TABLE)
      .select('id,reference,status,name,email,course,assigned_to,created_at,updated_at')
      .order('created_at', { ascending: false }).limit(2000);
    if (error) throw new Error(`Could not load applications: ${error.message}`);
    return data.map(summary);
  }
  return readLocal().map(summary).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

async function get(id) {
  if (!/^[\w-]{6,64}$/.test(String(id))) return null;
  if (remote.ENABLED) {
    const { data, error } = await sb().from(TABLE).select('*').eq('id', id).maybeSingle();
    if (error) throw new Error(`Could not load application: ${error.message}`);
    return data ? toRecord(data) : null;
  }
  return readLocal().find((r) => r.id === id) || null;
}

async function countNew() {
  if (remote.ENABLED) {
    const { count, error } = await sb().from(TABLE).select('id', { count: 'exact', head: true }).eq('status', 'New');
    if (error) return 0;
    return count || 0;
  }
  return readLocal().filter((r) => r.status === 'New').length;
}

async function create(record) {
  const now = new Date().toISOString();
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    const row = { ...record, reference, status: 'New', createdAt: now, updatedAt: now,
      history: [{ at: now, by: 'Applicant', to: 'New', note: 'Application submitted online' }], notes: [], assignedTo: '' };
    if (remote.ENABLED) {
      const { data, error } = await sb().from(TABLE).insert({
        reference, status: 'New', name: row.applicantName, email: row.applicant.email, course: row.course.label, data: row,
      }).select('id,reference').single();
      if (error && /duplicate|unique/i.test(error.message)) continue; // reference clash: try another
      if (error) throw new Error(`Could not save application: ${error.message}`);
      return { id: data.id, reference: data.reference };
    }
    const rows = readLocal();
    if (rows.some((r) => r.reference === reference)) continue;
    const id = crypto.randomUUID();
    rows.push({ id, name: row.applicantName, email: row.applicant.email, ...row });
    writeLocal(rows);
    return { id, reference };
  }
  throw new Error('Could not allocate a reference number');
}

// Apply a change from staff: patch fields and/or append to history/notes.
async function update(id, fn) {
  const current = await get(id);
  if (!current) return null;
  const next = fn(JSON.parse(JSON.stringify(current)));
  next.updatedAt = new Date().toISOString();
  if (remote.ENABLED) {
    const { id: _i, reference, status, assignedTo, createdAt, updatedAt, ...data } = next;
    const { error } = await sb().from(TABLE).update({
      status, assigned_to: assignedTo || null, updated_at: updatedAt,
      data: { ...data, reference, status, assignedTo, createdAt, updatedAt },
    }).eq('id', id);
    if (error) throw new Error(`Could not update application: ${error.message}`);
  } else {
    const rows = readLocal();
    const i = rows.findIndex((r) => r.id === id);
    rows[i] = { ...next, name: rows[i].name, email: rows[i].email };
    writeLocal(rows);
  }
  return next;
}

async function remove(id) {
  const rec = await get(id);
  if (!rec) return;
  const paths = (rec.documents || []).map((d) => d.path);
  if (remote.ENABLED) {
    if (paths.length) await sb().storage.from(BUCKET).remove(paths);
    const { error } = await sb().from(TABLE).delete().eq('id', id);
    if (error) throw new Error(`Could not delete application: ${error.message}`);
  } else {
    paths.forEach((p) => { const f = path.join(localDocs(), p); if (f.startsWith(localDocs()) && fs.existsSync(f)) fs.unlinkSync(f); });
    writeLocal(readLocal().filter((r) => r.id !== id));
  }
}

// ---------- documents ----------
// Validate requested uploads and hand back one upload target per file.
async function uploadSlots(token, files) {
  if (!/^[a-f0-9]{24}$/.test(token)) throw new Error('Invalid upload session');
  if (!Array.isArray(files) || !files.length || files.length > MAX_DOCS) throw new Error(`Please attach between 1 and ${MAX_DOCS} files`);
  return Promise.all(files.map(async (f) => {
    const name = String(f.name || 'file').slice(0, 120);
    if (!DOC_EXT.test(name) || (f.type && !DOC_TYPES.test(f.type))) throw new Error(`${name}: only PDF, JPG, PNG or HEIC files are accepted`);
    if (!(f.size > 0) || f.size > MAX_DOC_BYTES) throw new Error(`${name}: files must be under 10 MB`);
    const ext = path.extname(name).toLowerCase();
    const filePath = `${token}/${crypto.randomBytes(8).toString('hex')}${ext}`;
    if (remote.ENABLED) {
      const { data, error } = await sb().storage.from(BUCKET).createSignedUploadUrl(filePath);
      if (error) throw new Error(`Upload unavailable: ${error.message}`);
      return { path: filePath, url: data.signedUrl, method: 'PUT', mode: 'supabase' };
    }
    return { path: filePath, url: `/apply/upload-local/${filePath}`, method: 'PUT', mode: 'local' };
  }));
}

// Local mode only: receive the raw file body for a slot created above.
function saveLocalUpload(filePath, buffer) {
  if (!/^[a-f0-9]{24}\/[a-f0-9]{16}\.(pdf|jpe?g|png|heic|heif|webp)$/i.test(filePath)) throw new Error('Invalid upload path');
  if (!buffer.length || buffer.length > MAX_DOC_BYTES) throw new Error('File too large');
  const full = path.join(localDocs(), filePath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, buffer);
}

// On submit: keep only documents that really were uploaded into this form's folder.
async function verifyUploads(token, docs) {
  const claimed = (docs || []).filter((d) => d && typeof d.path === 'string' && d.path.startsWith(token + '/'));
  if (!claimed.length) return [];
  let present;
  if (remote.ENABLED) {
    const { data, error } = await sb().storage.from(BUCKET).list(token, { limit: 100 });
    if (error) throw new Error(`Could not check uploads: ${error.message}`);
    present = new Set(data.map((o) => `${token}/${o.name}`));
  } else {
    const dir = path.join(localDocs(), token);
    present = new Set(fs.existsSync(dir) ? fs.readdirSync(dir).map((n) => `${token}/${n}`) : []);
  }
  return claimed.filter((d) => present.has(d.path)).slice(0, MAX_DOCS).map((d) => ({
    id: crypto.randomBytes(5).toString('hex'), path: d.path,
    category: String(d.category || 'other').slice(0, 40), label: String(d.label || 'Document').slice(0, 80),
    name: String(d.name || 'document').slice(0, 120), size: Number(d.size) || 0, type: String(d.type || '').slice(0, 60),
  }));
}

// Short-lived link for staff to open a private document (local mode streams via an admin route).
async function documentLink(doc) {
  if (remote.ENABLED) {
    const { data, error } = await sb().storage.from(BUCKET).createSignedUrl(doc.path, 300);
    if (error) throw new Error(`Could not open document: ${error.message}`);
    return data.signedUrl;
  }
  return null;
}
function localDocumentPath(doc) {
  const full = path.join(localDocs(), doc.path);
  return full.startsWith(localDocs()) && fs.existsSync(full) ? full : null;
}

module.exports = {
  STATUSES, OPEN, MAX_DOC_BYTES, MAX_DOCS, newToken,
  list, get, countNew, create, update, remove,
  uploadSlots, saveLocalUpload, verifyUploads, documentLink, localDocumentPath,
};
