import crypto from "node:crypto";

const SCRYPT_PREFIX = "scrypt";

/** Hashes a plain-text password using Node crypto scrypt with a random 16-byte salt. */
export function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${SCRYPT_PREFIX}:${salt}:${derived}`;
}

/** Verifies a plain-text password against a stored `scrypt:<salt>:<hex>` digest in constant time. */
export function verifyPassword(password, storedHash) {
  if (!password || typeof storedHash !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}
