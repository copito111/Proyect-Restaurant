import crypto from 'node:crypto';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const NAME_PATTERN = /^[\p{L}\s'.-]+$/u;

export function normalizeEmail(email = '') {
  return String(email).trim().toLowerCase();
}

export function isValidEmail(email) {
  const clean = normalizeEmail(email);
  return Boolean(clean && !/\s/.test(clean) && EMAIL_PATTERN.test(clean));
}

export function isValidName(name) {
  const clean = String(name || '').trim();
  return clean.length >= 3 && clean.length <= 60 && NAME_PATTERN.test(clean);
}

export function isStrongPassword(password = '') {
  const value = String(password);
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value)
  );
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function generateResetCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashResetCode(code) {
  return crypto.createHash('sha256').update(String(code).trim()).digest('hex');
}

export function verifyResetCode(code, expectedHash) {
  const actualBuf = Buffer.from(hashResetCode(code), 'hex');
  const expectedBuf = Buffer.from(String(expectedHash || ''), 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
