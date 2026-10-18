// Content store: one JSON document holding all site content.
// Local: data/db.json. Supabase: a single jsonb row in `site_content`.
// Reads come from an in-memory copy; call `await ready()` once per request before using it.
// Writes update the copy immediately and are persisted by `await flush()` (server.js flushes
// before every redirect/render, so serverless functions never finish with unsaved changes).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const remote = require('./remote');

const PUBLIC_TTL_MS = 10 * 1000; // how stale public pages may be on a warm serverless instance
let cache = null;
let loadedAt = 0;
let pending = null;

function dbPath() {
  return path.join(require('./paths').DATA_DIR, 'db.json');
}

async function fetchRemote() {
  const sb = remote.supabase();
  const read = () => sb.from(remote.TABLE).select('data').eq('id', remote.ROW_ID).maybeSingle();
  let { data, error } = await read();
  if (error) throw new Error(`Supabase read failed: ${error.message}`);
  if (!data) {
    if (!process.env.ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD must be set for the first start on Supabase.');
    const starter = require('../data/seed').build(process.env.ADMIN_PASSWORD);
    // ignoreDuplicates: if two cold starts race, the first insert wins and both re-read it
    const ins = await sb.from(remote.TABLE).upsert({ id: remote.ROW_ID, data: starter }, { onConflict: 'id', ignoreDuplicates: true });
    if (ins.error) throw new Error(`Supabase seed failed: ${ins.error.message}`);
    console.log('[db] Seeded Supabase with starter content.');
    ({ data, error } = await read());
    if (error || !data) throw new Error(`Supabase read after seed failed: ${error ? error.message : 'no row'}`);
  }
  return data.data;
}

// Make sure the in-memory copy is loaded (and fresh enough).
async function ready({ fresh = false } = {}) {
  if (pending) await flush();
  if (remote.ENABLED) {
    if (!cache || fresh || Date.now() - loadedAt > PUBLIC_TTL_MS) {
      cache = await fetchRemote();
      loadedAt = Date.now();
    }
  } else if (!cache) {
    if (!fs.existsSync(dbPath())) require('../data/seed').seed();
    cache = JSON.parse(fs.readFileSync(dbPath(), 'utf8'));
  }
  return cache;
}

function load() {
  if (!cache) throw new Error('db.load() called before db.ready()');
  return cache;
}

function save() {
  if (remote.ENABLED) {
    const snapshot = JSON.parse(JSON.stringify(cache));
    const prev = pending || Promise.resolve();
    pending = prev.then(async () => {
      const { error } = await remote.supabase().from(remote.TABLE)
        .upsert({ id: remote.ROW_ID, data: snapshot, updated_at: new Date().toISOString() });
      if (error) throw new Error(`Supabase save failed: ${error.message}`);
    });
  } else {
    const tmp = dbPath() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
    fs.renameSync(tmp, dbPath());
  }
}

// Wait for queued remote writes. Throws if a save failed so the request shows an error.
async function flush() {
  const p = pending;
  if (!p) return;
  try { await p; } finally { if (pending === p) pending = null; }
}

const id = () => crypto.randomBytes(6).toString('hex');

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// Generic collection helpers
function list(name) { return load()[name] || []; }
function findBy(name, field, value) { return list(name).find((x) => x[field] === value); }
function insert(name, item) {
  const db = load();
  db[name] = db[name] || [];
  const row = { id: id(), createdAt: new Date().toISOString(), ...item };
  db[name].push(row);
  save();
  return row;
}
function update(name, itemId, patch) {
  const row = list(name).find((x) => x.id === itemId);
  if (!row) return null;
  Object.assign(row, patch, { updatedAt: new Date().toISOString() });
  save();
  return row;
}
function remove(name, itemId) {
  const db = load();
  const before = (db[name] || []).length;
  db[name] = (db[name] || []).filter((x) => x.id !== itemId);
  if (db[name].length !== before) save();
}
function move(name, itemId, dir) {
  const arr = load()[name] || [];
  const i = arr.findIndex((x) => x.id === itemId);
  const j = i + (dir === 'up' ? -1 : 1);
  if (i < 0 || j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  save();
}

function settings() { return load().settings; }
function updateSettings(patch) { Object.assign(load().settings, patch); save(); }

module.exports = {
  ready, flush, load, save, id, slugify, list, findBy, insert, update, remove, move, settings, updateSettings,
  getById: (name, itemId) => list(name).find((x) => x.id === itemId),
};
