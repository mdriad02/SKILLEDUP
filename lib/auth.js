// Password hashing (scrypt) and stateless signed-cookie sessions.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const remote = require('./remote');

const COOKIE = 'su_admin';
const MAX_AGE_MS = 1000 * 60 * 60 * 8; // 8 hours

let cachedSecret = null;
function secret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (cachedSecret) return cachedSecret;
  if (remote.ENABLED) {
    // No writable disk on serverless: derive a stable secret from the (already secret) service key.
    cachedSecret = crypto.createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY).update('skilledup-session-v1').digest('hex');
  } else {
    const file = path.join(require('./paths').DATA_DIR, '.session-secret');
    if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'));
    cachedSecret = fs.readFileSync(file, 'utf8').trim();
  }
  return cachedSecret;
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(pw, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(pw, salt, 64);
  const known = Buffer.from(hash, 'hex');
  return known.length === test.length && crypto.timingSafeEqual(known, test);
}

const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

function issue(res, user) {
  const payload = Buffer.from(JSON.stringify({ u: user.id, v: user.sessionVersion || 0, exp: Date.now() + MAX_AGE_MS })).toString('base64url');
  res.cookie(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: 'strict', maxAge: MAX_AGE_MS,
    secure: process.env.NODE_ENV === 'production',
  });
}

function read(req) {
  const raw = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const [payload, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return data.exp > Date.now() ? data : null;
  } catch { return null; }
}

function clear(res) { res.clearCookie(COOKIE); }

// Naive in-memory login throttle: 8 failed attempts per IP per 15 minutes.
const attempts = new Map();
function throttled(ip) {
  const a = attempts.get(ip);
  return a && a.count >= 8 && Date.now() - a.first < 15 * 60 * 1000;
}
function recordFailure(ip) {
  const a = attempts.get(ip);
  if (!a || Date.now() - a.first > 15 * 60 * 1000) attempts.set(ip, { count: 1, first: Date.now() });
  else a.count++;
}
function resetFailures(ip) { attempts.delete(ip); }

module.exports = { hashPassword, verifyPassword, issue, read, clear, throttled, recordFailure, resetFailures };
