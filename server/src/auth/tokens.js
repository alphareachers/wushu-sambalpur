import crypto from "node:crypto";
import mongoose from "mongoose";
import { ActiveSessionModel } from "../models/ActiveSession.js";
import { RevokedSessionModel } from "../models/RevokedSession.js";

export const SESSION_COOKIE_NAME = "wushu_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 8;
export const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 7;
export const SESSION_INACTIVITY_MS = 30 * 60 * 1000;

const DB_TOUCH_THROTTLE_MS = 30 * 1000;
const MAX_REVOKED_MEMORY = 5000;
const MAX_ACTIVE_MEMORY = 5000;
const revokedMemorySessions = new Map();
const activeMemorySessions = new Map();

function assertTokenDbOrTest() {
  if (mongoose.connection.readyState === 1) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

export function getSessionInactivityMs() {
  const raw = Number(process.env.SESSION_INACTIVITY_MS);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return SESSION_INACTIVITY_MS;
}

function pruneRevokedMemory(nowMs = Date.now()) {
  for (const [sid, expMs] of revokedMemorySessions.entries()) {
    if (expMs <= nowMs) revokedMemorySessions.delete(sid);
  }
  while (revokedMemorySessions.size >= MAX_REVOKED_MEMORY) {
    const oldest = revokedMemorySessions.keys().next().value;
    if (oldest === undefined) break;
    revokedMemorySessions.delete(oldest);
  }
}

function pruneActiveMemory(nowMs = Date.now()) {
  const maxIdle = getSessionInactivityMs();
  for (const [sid, entry] of activeMemorySessions.entries()) {
    if (entry.expiresAtMs <= nowMs || nowMs - entry.lastActivityAtMs > maxIdle) {
      activeMemorySessions.delete(sid);
    }
  }
  while (activeMemorySessions.size >= MAX_ACTIVE_MEMORY) {
    const oldest = activeMemorySessions.keys().next().value;
    if (oldest === undefined) break;
    activeMemorySessions.delete(oldest);
  }
}

export async function registerActiveSession(sid, adminId, expSeconds, nowMs = Date.now()) {
  assertTokenDbOrTest();
  if (!sid || typeof sid !== "string") return;
  const expiresAtMs =
    (typeof expSeconds === "number" ? expSeconds : Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS) *
    1000;
  if (expiresAtMs <= nowMs) return;

  pruneActiveMemory(nowMs);
  activeMemorySessions.set(sid, {
    adminId: String(adminId || ""),
    lastActivityAtMs: nowMs,
    lastDbSyncMs: nowMs,
    expiresAtMs,
  });

  if (mongoose.connection.readyState === 1) {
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
}

export async function validateAndTouchSession(payload, nowMs = Date.now()) {
  assertTokenDbOrTest();
  const sid = payload?.sid;
  const inactivityMs = getSessionInactivityMs();
  if (!sid || typeof sid !== "string") {
    if (nowMs - (payload?.iatMs || 0) > inactivityMs) {
      return { ok: false, reason: "idle_timeout" };
    }
    return { ok: true };
  }

  let entry = activeMemorySessions.get(sid);
  if (!entry && mongoose.connection.readyState === 1) {
    const doc = await ActiveSessionModel.findOne({ sid }).lean();
    if (doc) {
      entry = {
        adminId: String(doc.adminId || payload.sub || ""),
        lastActivityAtMs: new Date(doc.lastActivityAt).getTime(),
        lastDbSyncMs: new Date(doc.lastActivityAt).getTime(),
        expiresAtMs: new Date(doc.expiresAt).getTime(),
      };
      activeMemorySessions.set(sid, entry);
    }
  }

  if (!entry) {
    if (nowMs - (payload.iatMs || 0) > inactivityMs) {
      await revokeSessionId(sid, payload.exp);
      return { ok: false, reason: "idle_timeout" };
    }
    await registerActiveSession(sid, payload.sub, payload.exp, nowMs);
    return { ok: true };
  }

  if (nowMs - entry.lastActivityAtMs > inactivityMs) {
    activeMemorySessions.delete(sid);
    await revokeSessionId(sid, payload.exp);
    if (mongoose.connection.readyState === 1) {
      await ActiveSessionModel.deleteOne({ sid });
    }
    return { ok: false, reason: "idle_timeout" };
  }

  entry.lastActivityAtMs = nowMs;
  if (
    mongoose.connection.readyState === 1 &&
    nowMs - (entry.lastDbSyncMs || 0) >= DB_TOUCH_THROTTLE_MS
  ) {
    entry.lastDbSyncMs = nowMs;
    await ActiveSessionModel.updateOne({ sid }, { $set: { lastActivityAt: new Date(nowMs) } });
  }
  return { ok: true };
}

export async function revokeSessionId(sid, expSeconds) {
  assertTokenDbOrTest();
  if (!sid || typeof sid !== "string") return;
  activeMemorySessions.delete(sid);
  const expMs =
    (typeof expSeconds === "number"
      ? expSeconds
      : Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS) * 1000;
  if (expMs <= Date.now()) return;

  pruneRevokedMemory();
  revokedMemorySessions.set(sid, expMs);

  if (mongoose.connection.readyState === 1) {
    await ActiveSessionModel.deleteOne({ sid });
    await RevokedSessionModel.updateOne(
      { sid },
      { $set: { sid, expiresAt: new Date(expMs) } },
      { upsert: true },
    );
  }
}

export async function isSessionRevoked(sid) {
  assertTokenDbOrTest();
  if (!sid || typeof sid !== "string") return false;
  const memExp = revokedMemorySessions.get(sid);
  if (memExp !== undefined) {
    if (memExp > Date.now()) return true;
    revokedMemorySessions.delete(sid);
  }
  if (mongoose.connection.readyState === 1) {
    const found = await RevokedSessionModel.exists({ sid, expiresAt: { $gt: new Date() } });
    return Boolean(found);
  }
  return false;
}

export function clearRevokedSessionsForTests() {
  revokedMemorySessions.clear();
  activeMemorySessions.clear();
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
  if (process.env.NODE_ENV === "production") {
    parts.push("Secure");
  }
  return parts.join("; ");
}
