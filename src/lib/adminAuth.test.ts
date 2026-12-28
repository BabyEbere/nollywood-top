import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractBearerToken,
  hashAdminPassword,
  isSafeImageUrl,
  isValidAdminEmail,
  issueAdminSessionToken,
  normalizeAdminEmail,
  parseAdminAccountSetting,
  verifyAdminPasswordHash,
  verifyAdminSessionToken,
} from './adminAuth.js';

test('hashAdminPassword and verifyAdminPasswordHash validate scrypt hashes safely', () => {
  const hash = hashAdminPassword('StrongNwoodPass2026!');
  assert.equal(hash.startsWith('scrypt:'), true);
  assert.equal(verifyAdminPasswordHash('StrongNwoodPass2026!', hash), true);
  assert.equal(verifyAdminPasswordHash('WrongPass2026!', hash), false);
  assert.equal(verifyAdminPasswordHash('', hash), false);
  assert.equal(verifyAdminPasswordHash('StrongNwoodPass2026!', 'malformed'), false);
});

test('issueAdminSessionToken and verifyAdminSessionToken reject tampered tokens', () => {
  const token = issueAdminSessionToken();
  const verified = verifyAdminSessionToken(token);
  assert.equal(verified?.role, 'control_nwood_admin');

  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifyAdminSessionToken(tampered), null);
  assert.equal(verifyAdminSessionToken(''), null);
});

test('extractBearerToken extracts Bearer token case-insensitively', () => {
  assert.equal(extractBearerToken('Bearer abc.def'), 'abc.def');
  assert.equal(extractBearerToken('bearer xyz'), 'xyz');
  assert.equal(extractBearerToken('Basic foo'), '');
  assert.equal(extractBearerToken(''), '');
});

test('isSafeImageUrl allows safe portrait URLs and blocks javascript/data/XSS vectors', () => {
  assert.equal(isSafeImageUrl(''), true);
  assert.equal(isSafeImageUrl('/uploads/cast/actor-123.webp'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeImageUrl('https://cdn.example.com/portraits/ruth.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:image/svg+xml,<svg onload=alert(1)>'), false);
  assert.equal(isSafeImageUrl('/uploads/cast/../../etc/passwd'), false);
  assert.equal(isSafeImageUrl('//evil.example/img.png'), false);
});

test('admin account email normalization, validation, and profile parsing work safely', () => {
  assert.equal(normalizeAdminEmail('  Editor@Nollywood.Top '), 'editor@nollywood.top');
  assert.equal(isValidAdminEmail('editor@nollywood.top'), true);
  assert.equal(isValidAdminEmail('not-an-email'), false);

  const parsed = parseAdminAccountSetting(
    JSON.stringify({ name: 'Chidi Admin', email: 'Admin@Nollywood.Top', createdAt: '2026-12-28T00:00:00Z' })
  );
  assert.deepEqual(parsed, {
    name: 'Chidi Admin',
    email: 'admin@nollywood.top',
    createdAt: '2026-12-28T00:00:00Z',
  });
  assert.equal(parseAdminAccountSetting('invalid-json'), null);

  const token = issueAdminSessionToken(parsed);
  const verified = verifyAdminSessionToken(token);
  assert.equal(verified?.email, 'admin@nollywood.top');
  assert.equal(verified?.name, 'Chidi Admin');
});
