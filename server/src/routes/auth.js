import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { getGoogleClientId, verifyGoogleIdToken } from "../auth/googleAuth.js";
import { hashPassword, validatePasswordStrength } from "../auth/passwords.js";
import { authenticateRequest, requireAuth } from "../auth/permissions.js";
import { clientIpKey, createBoundedLimiter } from "../auth/rateLimitStore.js";
import {
  changeAdminPassword,
  ensureBootstrapped,
  listAdmins,
  verifyAdminCurrentPassword,
  verifyAndLoginAdmin,
  verifyAndLoginAdminWithGoogle,
} from "../auth/rbacStore.js";
import {
  clearRevokedSessionsForTests,
  createSessionToken,
  formatSessionCookie,
  getSessionInactivityMs,
  parseCookieHeader,
  registerActiveSession,
  revokeSessionId,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "../auth/tokens.js";
import authRecoveryRouter, { clearRecoveryRateLimitForTests } from "./authRecovery.js";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const loginLimiter = createBoundedLimiter({
  windowMs: LOGIN_WINDOW_MS,
  limit: MAX_FAILED_ATTEMPTS,
  skipSuccessfulRequests: true,
  errorMessage: "Too many failed login attempts. Try again later.",
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 120) : "";
    return `${clientIpKey(req)}:login:${email}`;
  },
});

function toClientUser(admin) {
  if (!admin) return null;
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    roleId: admin.roleId,
    roleName: admin.roleName,
    roleSlug: admin.roleSlug,
    isSuperAdmin: admin.isSuperAdmin,
    mustChangePassword: Boolean(admin.mustChangePassword),
    permissions: admin.mustChangePassword ? [] : admin.permissions,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt,
  };
}

export function clearAuthRateLimitForTests() {
  void loginLimiter.store.resetAll();
  clearRecoveryRateLimitForTests();
  clearRevokedSessionsForTests();
}

const router = Router();

router.post(
  "/login",
  loginLimiter.middleware,
  wrap(async (req, res) => {
    const body = req.body ?? {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const configuredEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const configuredHash = process.env.ADMIN_PASSWORD_HASH || "";
    const secret = process.env.AUTH_SECRET || "";

    await ensureBootstrapped();
    const existingAdmins = await listAdmins();
    const hasConfiguredAuth =
      Boolean(secret) && (Boolean(configuredEmail && configuredHash) || existingAdmins.length > 0);

    if (!hasConfiguredAuth) {
      console.error("Server auth login blocked: auth configuration is incomplete.");
      res.status(503).json({
        error: "Server admin authentication is not configured yet.",
      });
      return;
    }

    const result = await verifyAndLoginAdmin(email, password);
    if (!result.ok) {
      await recordAuditEvent({
        actor: null,
        action: "auth.login_failed",
        targetType: "auth",
        targetId: result.adminId || "",
        targetLabel: email,
        metadata: { reason: result.reason },
      });
      if (result.reason === "account_inactive") {
        res.status(403).json({
          error: "This administrator account is currently deactivated or pending activation.",
        });
        return;
      }
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const token = createSessionToken(result.user, secret, SESSION_TTL_SECONDS);
    const verified = verifySessionToken(token, secret);
    if (verified?.sid) {
      await registerActiveSession(verified.sid, result.user.id, verified.exp);
    }
    res.setHeader("Set-Cookie", formatSessionCookie(token, null));

    await recordAuditEvent({
      actor: result.user,
      action: "auth.login_success",
      targetType: "auth",
      targetId: result.user.id,
      targetLabel: result.user.email,
      metadata: { roleName: result.user.roleName },
    });

    res.json({ user: toClientUser(result.user) });
  }),
);

router.get("/google/config", (_req, res) => {
  const clientId = getGoogleClientId();
  res.json({ enabled: Boolean(clientId), clientId });
});

router.post(
  "/google",
  loginLimiter.middleware,
  wrap(async (req, res) => {
    const credential = typeof req.body?.credential === "string" ? req.body.credential.trim() : "";
    const secret = process.env.AUTH_SECRET || "";

    if (!secret) {
      res.status(503).json({ error: "Server authentication secret is not configured." });
      return;
    }

    const verifiedGoogle = await verifyGoogleIdToken(credential);
    if (!verifiedGoogle.ok) {
      res.status(401).json({ error: verifiedGoogle.error });
      return;
    }

    const result = await verifyAndLoginAdminWithGoogle(verifiedGoogle.email);
    if (!result.ok) {
      await recordAuditEvent({
        actor: null,
        action: "auth.google_login_denied",
        targetType: "auth",
        targetId: result.adminId || "",
        targetLabel: verifiedGoogle.email,
        metadata: { reason: result.reason },
      });
      if (result.reason === "account_inactive") {
        res.status(403).json({
          error: "This administrator account is currently deactivated or pending activation.",
        });
        return;
      }
      res.status(403).json({
        error: "No authorized admin or staff account is registered with this Google email.",
      });
      return;
    }

    const token = createSessionToken(result.user, secret, SESSION_TTL_SECONDS);
    const verifiedToken = verifySessionToken(token, secret);
    if (verifiedToken?.sid) {
      await registerActiveSession(verifiedToken.sid, result.user.id, verifiedToken.exp);
    }
    res.setHeader("Set-Cookie", formatSessionCookie(token, null));

    await recordAuditEvent({
      actor: result.user,
      action: "auth.login_success",
      targetType: "auth",
      targetId: result.user.id,
      targetLabel: result.user.email,
      metadata: { method: "google", roleName: result.user.roleName },
    });

    res.json({ user: toClientUser(result.user) });
  }),
);

router.get(
  "/me",
  wrap(async (req, res) => {
    const auth = await authenticateRequest(req);
    if (!auth.ok) {
      if (auth.reason === "idle_timeout") {
        res.setHeader("Set-Cookie", formatSessionCookie("", 0));
      }
      res.status(401).json({
        authenticated: false,
        expired: auth.reason === "idle_timeout",
        error: auth.error,
      });
      return;
    }
    res.json({
      authenticated: true,
      user: toClientUser(auth.user),
      inactivityTimeoutMs: getSessionInactivityMs(),
    });
  }),
);

router.post(
  "/logout",
  wrap(async (req, res) => {
    const auth = await authenticateRequest(req).catch(() => ({ ok: false }));
    const secret = process.env.AUTH_SECRET || "";
    const token = parseCookieHeader(req.headers.cookie)[SESSION_COOKIE_NAME];
    const payload = auth?.payload || (secret ? verifySessionToken(token, secret) : null);
    if (payload?.sid) {
      await revokeSessionId(payload.sid, payload.exp);
    }
    res.setHeader("Set-Cookie", formatSessionCookie("", 0));
    if (auth?.ok && auth.user) {
      await recordAuditEvent({
        actor: auth.user,
        action: "auth.logout",
        targetType: "auth",
        targetId: auth.user.id,
        targetLabel: auth.user.email,
      });
    }
    res.json({ ok: true });
  }),
);

router.post(
  "/change-password",
  requireAuth,
  wrap(async (req, res) => {
    const body = req.body ?? {};
    const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
    const confirmPassword = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400).json({ error: "All password fields are required." });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: "New password and confirmation do not match." });
      return;
    }
    if (currentPassword === newPassword) {
      res.status(400).json({ error: "New password must be different from the current password." });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const matches = await verifyAdminCurrentPassword(req.user.id, currentPassword);
    if (!matches) {
      res.status(401).json({ error: "Current password is incorrect." });
      return;
    }

    const wasForcedFirstChange = Boolean(req.user.mustChangePassword);
    const updated = await changeAdminPassword(req.user.id, hashPassword(newPassword));
    const secret = process.env.AUTH_SECRET || "";

    if (wasForcedFirstChange) {
      res.setHeader("Set-Cookie", formatSessionCookie("", 0));
    } else {
      const freshToken = createSessionToken(updated, secret, SESSION_TTL_SECONDS);
      res.setHeader("Set-Cookie", formatSessionCookie(freshToken, null));
    }

    await recordAuditEvent({
      actor: req.user,
      action: "auth.password_changed",
      targetType: "auth",
      targetId: req.user.id,
      targetLabel: req.user.email,
      metadata: { forcedFirstLogin: wasForcedFirstChange },
    });

    res.json({
      ok: true,
      requiresRelogin: wasForcedFirstChange,
      user: wasForcedFirstChange ? undefined : toClientUser(updated),
      message: wasForcedFirstChange
        ? "Password created successfully! Please sign in with your new password to access your dashboard."
        : "Password updated successfully. Other active sessions have been signed out.",
    });
  }),
);

router.use(authRecoveryRouter);

export default router;
