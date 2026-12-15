import { Router } from "express";
import { verifyPassword } from "../auth/passwords.js";
import { DISTRICT_ADMIN_PERMISSIONS } from "../auth/permissions.js";
import {
  createSessionToken,
  formatSessionCookie,
  parseCookieHeader,
  REMEMBER_TTL_SECONDS,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "../auth/tokens.js";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const failedAttempts = new Map();

function attemptKey(req, email) {
  return `${req.ip || "local"}:${email}`;
}

function isRateLimited(key, now = Date.now()) {
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailure(key, now = Date.now()) {
  const entry = failedAttempts.get(key);
  if (!entry || now - entry.windowStart > LOGIN_WINDOW_MS) {
    failedAttempts.set(key, { count: 1, windowStart: now });
    return;
  }
  entry.count += 1;
}

export function clearAuthRateLimitForTests() {
  failedAttempts.clear();
}

const router = Router();

router.post("/login", (req, res) => {
  const body = req.body ?? {};
  const portal = typeof body.portal === "string" ? body.portal.trim() : "districtAdmin";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (portal !== "districtAdmin") {
    res.status(403).json({
      error: "Only the District Admin login is active in this phase.",
    });
    return;
  }

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const configuredEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH || "";
  const secret = process.env.AUTH_SECRET || "";

  if (!configuredEmail || !configuredHash || !secret) {
    res.status(503).json({
      error:
        "Server admin authentication is not configured yet. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and AUTH_SECRET in server/.env.",
    });
    return;
  }

  const key = attemptKey(req, email);
  if (isRateLimited(key)) {
    res.status(429).json({ error: "Too many failed login attempts. Try again later." });
    return;
  }

  const emailMatches = email === configuredEmail;
  const passwordMatches = verifyPassword(password, configuredHash);

  if (!emailMatches || !passwordMatches) {
    recordFailure(key);
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  failedAttempts.delete(key);
  const rememberMe = Boolean(body.rememberMe);
  const ttlSeconds = rememberMe ? REMEMBER_TTL_SECONDS : SESSION_TTL_SECONDS;
  const user = {
    id: "admin-1",
    name: (process.env.ADMIN_NAME || "District Administrator").trim(),
    email: configuredEmail,
    permissions: DISTRICT_ADMIN_PERMISSIONS,
  };

  const token = createSessionToken(user, secret, ttlSeconds);
  res.setHeader("Set-Cookie", formatSessionCookie(token, rememberMe ? ttlSeconds : null));
  res.json({ user });
});

router.get("/me", (req, res) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const user = verifySessionToken(cookies[SESSION_COOKIE_NAME], process.env.AUTH_SECRET || "");
  if (!user) {
    res.status(401).json({ authenticated: false, error: "Not signed in." });
    return;
  }
  res.json({ authenticated: true, user });
});

router.post("/logout", (_req, res) => {
  res.setHeader("Set-Cookie", formatSessionCookie("", 0));
  res.json({ ok: true });
});

export default router;
