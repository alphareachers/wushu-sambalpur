import crypto from "node:crypto";

const SCRYPT_KEY_LENGTH = 64;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEY_LENGTH).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== "string" || typeof storedHash !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  const expected = Buffer.from(hexDigest, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function validatePasswordStrength(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (password.length > 128) {
    return "Password must be at most 128 characters long.";
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return "Password must include both uppercase and lowercase letters.";
  }
  if (!/\d/.test(password)) {
    return "Password must include at least one number.";
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must include at least one special character.";
  }
  return null;
}

export function validateDirectPassword(password, confirmPassword) {
  if (typeof password !== "string" || !password) {
    return "Password is required.";
  }
  if (password !== confirmPassword) {
    return "Password and confirmation do not match.";
  }
  return validatePasswordStrength(password);
}

export function generateSecureToken() {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateRecoveryCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOpaqueToken(rawToken) {
  if (typeof rawToken !== "string" || !rawToken.trim()) return "";
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

export function hashRecoveryCode(email, code) {
  if (typeof email !== "string" || typeof code !== "string") return "";
  const normalized = `${email.trim().toLowerCase()}:${code.trim()}`;
  return hashOpaqueToken(normalized);
}
