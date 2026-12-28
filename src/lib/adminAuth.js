// Server-side admin authentication & safe image URL helpers for /control-nwood.
// Supports process.env.ADMIN_PASSCODE override OR one-time first-run password claim
// persisted as an scrypt hash in Base by PookieTech (admin_settings), plus HMAC-SHA256
// Bearer session tokens kept strictly in client JS memory.

import crypto from 'node:crypto';

const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() ||
  crypto
    .createHmac('sha256', 'nollywood-top-control-session-v1')
    .update(
      `${process.env.BASE_API_KEY || ''}|${process.env.YOUTUBE_API_KEY || ''}|${process.env.GEMINI_API_KEY || ''}|${process.cwd()}`
    )
    .digest('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

let inMemoryAdminHash = '';
let inMemoryAdminAccount = null;

export function normalizeAdminEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidAdminEmail(email) {
  const clean = normalizeAdminEmail(email);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) && clean.length <= 160;
}

export function parseAdminAccountSetting(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') return null;
    const name = String(parsed.name || '').trim();
    const email = normalizeAdminEmail(parsed.email || '');
    if (!email) return null;
    return {
      name: name || 'Editorial Admin',
      email,
      createdAt: String(parsed.createdAt || ''),
    };
  } catch {
    return null;
  }
}

export function setInMemoryAdminAccount(account) {
  inMemoryAdminAccount = account ? parseAdminAccountSetting(account) : null;
}

export function getInMemoryAdminAccount() {
  return inMemoryAdminAccount;
}

export function hashAdminPassword(password) {
  const clean = String(password || '');
  if (clean.length < 6) {
    throw new Error('Admin password must be at least 6 characters.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(clean, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyAdminPasswordHash(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password || ''), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function getEnvAdminPasscode() {
  const raw = (process.env.ADMIN_PASSCODE || '').trim();
  if (!raw || raw.startsWith('<')) return '';
  return raw;
}

export function setInMemoryAdminHash(hash) {
  inMemoryAdminHash = String(hash || '');
}

export function getInMemoryAdminHash() {
  return inMemoryAdminHash;
}

export function verifyPlainPasscode(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * @param {{ name?: string; email?: string } | null} [account]
 */
export function issueAdminSessionToken(account = null) {
  const payload = {
    role: 'control_nwood_admin',
    name: account?.name || 'Editorial Admin',
    email: account?.email || '',
    iat: Date.now(),
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token) {
  const raw = String(token || '').trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (payload?.role !== 'control_nwood_admin') return null;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function extractBearerToken(authHeader) {
  const raw = String(authHeader || '').trim();
  const match = raw.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export function isSafeImageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return true;
  if (raw.startsWith('/uploads/cast/') || raw.startsWith('/src/assets/')) {
    return !raw.includes('..') && !raw.includes('\\');
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
