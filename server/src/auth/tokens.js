import crypto from "node:crypto";

export const SESSION_COOKIE_NAME = "wushu_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 7;

function sign(payloadB64, secret) {
  return crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export function createSessionToken(user, secret, ttlSeconds = SESSION_TTL_SECONDS) {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  const payload = {
    sub: String(user.id),
    email: user.email,
    tv: typeof user.tokenVersion === "number" ? user.tokenVersion : 0,
    sid: crypto.randomUUID(),
    iat: nowSec,
    iatMs: nowMs,
    exp: nowSec + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = sign(body, secret);
  return `${body}.${signature}`;
}

export function verifySessionToken(token, secret) {
  if (typeof token !== "string" || typeof secret !== "string" || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, signature] = parts;
  if (!body || !signature) return null;

  const expected = sign(body, secret);
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (parsed.exp <= nowSec) return null;
    return {
      sub: parsed.sub,
      email: typeof parsed.email === "string" ? parsed.email : "",
      tv: typeof parsed.tv === "number" ? parsed.tv : 0,
      sid: typeof parsed.sid === "string" ? parsed.sid : "",
      iat: typeof parsed.iat === "number" ? parsed.iat : 0,
      iatMs: typeof parsed.iatMs === "number" ? parsed.iatMs : (parsed.iat || 0) * 1000,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader) {
  if (!cookieHeader || typeof cookieHeader !== "string") return {};
  const result = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function formatSessionCookie(token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (typeof maxAgeSeconds === "number") {
    parts.push(`Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}`);
  }
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}
