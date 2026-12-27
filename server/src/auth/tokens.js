import crypto from "node:crypto";
import { requireDb } from "../config/db.js";
import { getSessionInactivityMs, isProductionEnv } from "../config/env.js";
import { ActiveSessionModel } from "../models/ActiveSession.js";
import { RevokedSessionModel } from "../models/RevokedSession.js";

export const SESSION_COOKIE_NAME = "wushu_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 7;
export const SESSION_INACTIVITY_MS = 30 * 60 * 1000;
export { getSessionInactivityMs };

const DB_TOUCH_THROTTLE_MS = 30 * 1000;

export async function registerActiveSession(sid, adminId, expSeconds, nowMs = Date.now()) {
  requireDb();
  if (!sid || typeof sid !== "string") return;
  const expiresAtMs =
    (typeof expSeconds === "number" ? expSeconds : Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS) *
    1000;
  if (expiresAtMs <= nowMs) return;

  await ActiveSessionModel.updateOne(
    { sid },
    {
      $set: {
        sid,
        adminId: String(adminId || ""),
        lastActivityAt: new Date(nowMs),
        expiresAt: new Date(expiresAtMs),
      },
    },
    { upsert: true },
  );
}

export async function validateAndTouchSession(payload, nowMs = Date.now()) {
  requireDb();
  const sid = payload?.sid;
  const inactivityMs = getSessionInactivityMs();
  if (!sid || typeof sid !== "string") {
    if (nowMs - (payload?.iatMs || 0) > inactivityMs) {
      return { ok: false, reason: "idle_timeout" };
    }
    return { ok: true };
  }

  const doc = await ActiveSessionModel.findOne({ sid }).lean();
  if (!doc) {
    if (nowMs - (payload.iatMs || 0) > inactivityMs) {
      await revokeSessionId(sid, payload.exp);
      return { ok: false, reason: "idle_timeout" };
    }
    await registerActiveSession(sid, payload.sub, payload.exp, nowMs);
    return { ok: true };
  }

  const lastActivityAtMs = new Date(doc.lastActivityAt).getTime();
  if (nowMs - lastActivityAtMs > inactivityMs) {
    await revokeSessionId(sid, payload.exp);
    await ActiveSessionModel.deleteOne({ sid });
    return { ok: false, reason: "idle_timeout" };
  }

  if (nowMs - lastActivityAtMs >= DB_TOUCH_THROTTLE_MS) {
    await ActiveSessionModel.updateOne({ sid }, { $set: { lastActivityAt: new Date(nowMs) } });
  }
  return { ok: true };
}

export async function revokeSessionId(sid, expSeconds) {
  requireDb();
  if (!sid || typeof sid !== "string") return;
  const expMs =
    (typeof expSeconds === "number"
      ? expSeconds
      : Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS) * 1000;
  if (expMs <= Date.now()) return;

  await ActiveSessionModel.deleteOne({ sid });
  await RevokedSessionModel.updateOne(
    { sid },
    { $set: { sid, expiresAt: new Date(expMs) } },
    { upsert: true },
  );
}

export async function isSessionRevoked(sid) {
  requireDb();
  if (!sid || typeof sid !== "string") return false;
  const found = await RevokedSessionModel.exists({ sid, expiresAt: { $gt: new Date() } });
  return Boolean(found);
}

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
  if (isProductionEnv()) {
    parts.push("Secure");
  }
  return parts.join("; ");
}
