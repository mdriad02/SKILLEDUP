// Tiny JSON-file datastore. Reads once, writes atomically on every change.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const { DATA_DIR } = require('./paths');
const DB_PATH = path.join(DATA_DIR, 'db.json');
let cache = null;

function load() {
  if (!cache) {
    if (!fs.existsSync(DB_PATH)) require('../data/seed').seed();
    cache = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  }
  return cache;
}

function save() {
  const tmp = DB_PATH + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  fs.renameSync(tmp, DB_PATH);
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
  load, save, id, slugify, list, findBy, insert, update, remove, move, settings, updateSettings,
  getById: (name, itemId) => list(name).find((x) => x.id === itemId),
};
