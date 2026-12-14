import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "wushu_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function signPayload(encodedPayload, secret) {
  return crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

export function createSessionToken(user, secret) {
  const payload = {
    sub: user.id,
    name: user.name,
    email: user.email,
    permissions: user.permissions,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signPayload(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expected = signPayload(encodedPayload, secret);
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!Array.isArray(parsed.permissions)) return null;
    return {
      id: String(parsed.sub || ""),
      name: String(parsed.name || ""),
      email: String(parsed.email || ""),
      permissions: parsed.permissions,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader = "") {
  const cookies = {};
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const value = part.slice(eqIndex + 1).trim();
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

export function formatSessionCookie(token, maxAgeSeconds = SESSION_TTL_SECONDS) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${secure}`;
}
