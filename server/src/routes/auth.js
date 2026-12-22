import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { getGoogleClientId, verifyGoogleIdToken } from "../auth/googleAuth.js";
import { isMailerConfigured, sendAuthEmail } from "../auth/mailer.js";
import {
  generateRecoveryCode,
  generateSecureToken,
  hashPassword,
  validatePasswordStrength,
} from "../auth/passwords.js";
import { authenticateRequest, requireAuth } from "../auth/permissions.js";
import { clientIpKey, createBoundedLimiter } from "../auth/rateLimitStore.js";
import {
  acceptAdminInvite,
  changeAdminPassword,
  consumePasswordResetCode,
  consumePasswordResetToken,
  ensureBootstrapped,
  getResolvedAdminByEmail,
  listAdmins,
  listRoles,
  setPasswordResetToken,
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
  REMEMBER_TTL_SECONDS,
  revokeSessionId,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  verifySessionToken,
} from "../auth/tokens.js";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const MAX_RESET_ATTEMPTS = 5;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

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

const forgotPasswordLimiter = createBoundedLimiter({
  windowMs: LOGIN_WINDOW_MS,
  limit: MAX_RESET_ATTEMPTS,
  errorMessage: "Too many password reset requests. Please wait before trying again.",
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 120) : "";
    return `${clientIpKey(req)}:forgot:${email || "unknown"}`;
  },
});

const resetPasswordLimiter = createBoundedLimiter({
  windowMs: LOGIN_WINDOW_MS,
  limit: 10,
  errorMessage: "Too many reset attempts. Try again later.",
  keyGenerator: (req) => `${clientIpKey(req)}:reset`,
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
  void forgotPasswordLimiter.store.resetAll();
  void resetPasswordLimiter.store.resetAll();
  clearRevokedSessionsForTests();
}

const router = Router();

router.get(
  "/roles",
  wrap(async (_req, res) => {
    await ensureBootstrapped();
    const roles = await listRoles({ includeSuperAdmin: false });
    res.json({
      roles: roles.map((r) => ({ id: r.id, name: r.name, slug: r.slug })),
    });
  }),
);

router.post(
  "/login",
  loginLimiter.middleware,
  wrap(async (req, res) => {
    const body = req.body ?? {};
    const portal = typeof body.portal === "string" ? body.portal.trim() : "districtAdmin";
    const selectedRoleId =
      typeof body.roleId === "string" && body.roleId.trim() && body.roleId.trim() !== "auto"
        ? body.roleId.trim()
        : "";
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

    await ensureBootstrapped();
    const existingAdmins = await listAdmins();
    const hasConfiguredAuth =
      Boolean(secret) && (Boolean(configuredEmail && configuredHash) || existingAdmins.length > 0);

    if (!hasConfiguredAuth) {
      res.status(503).json({
        error:
          "Server admin authentication is not configured yet. Set ADMIN_EMAIL, ADMIN_PASSWORD_HASH, and AUTH_SECRET in server/.env.",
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

    if (selectedRoleId && result.user.roleId !== selectedRoleId) {
      res.status(403).json({
        error: `This account is assigned to the "${result.user.roleName}" role, not the selected role.`,
      });
      return;
    }

    const rememberMe = Boolean(body.rememberMe);
    const ttlSeconds = rememberMe ? REMEMBER_TTL_SECONDS : SESSION_TTL_SECONDS;
    const token = createSessionToken(result.user, secret, ttlSeconds);
    const verified = verifySessionToken(token, secret);
    if (verified?.sid) {
      await registerActiveSession(verified.sid, result.user.id, verified.exp);
    }
    res.setHeader("Set-Cookie", formatSessionCookie(token, rememberMe ? ttlSeconds : null));

    await recordAuditEvent({
      actor: result.user,
      action: "auth.login_success",
      targetType: "auth",
      targetId: result.user.id,
      targetLabel: result.user.email,
      metadata: { rememberMe, roleName: result.user.roleName },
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
    const rememberMe = Boolean(req.body?.rememberMe);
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

    const ttlSeconds = rememberMe ? REMEMBER_TTL_SECONDS : SESSION_TTL_SECONDS;
    const token = createSessionToken(result.user, secret, ttlSeconds);
    const verifiedToken = verifySessionToken(token, secret);
    if (verifiedToken?.sid) {
      await registerActiveSession(verifiedToken.sid, result.user.id, verifiedToken.exp);
    }
    res.setHeader("Set-Cookie", formatSessionCookie(token, rememberMe ? ttlSeconds : null));

    await recordAuditEvent({
      actor: result.user,
      action: "auth.login_success",
      targetType: "auth",
      targetId: result.user.id,
      targetLabel: result.user.email,
      metadata: { method: "google", rememberMe, roleName: result.user.roleName },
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

router.post(
  "/forgot-password",
  forgotPasswordLimiter.middleware,
  wrap(async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

    if (!isMailerConfigured()) {
      res.status(503).json({
        error:
          "Password recovery email service is not configured yet. Add RESEND_API_KEY (or SMTP credentials) in server/.env.",
      });
      return;
    }

    if (!email || !EMAIL_RE.test(email)) {
      res.status(400).json({ error: "Please enter a valid registered email address." });
      return;
    }

    const admin = await getResolvedAdminByEmail(email);
    if (admin && admin.isActive && admin.status === "active") {
      const rawToken = generateSecureToken();
      const recoveryCode = generateRecoveryCode();
      await setPasswordResetToken(admin.id, rawToken, 15 * 60 * 1000, recoveryCode);
      const clientOrigin = (process.env.CLIENT_URL || "http://localhost:5174").replace(/\/+$/, "");
      const resetUrl = `${clientOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;

      try {
        await sendAuthEmail({
          to: admin.email,
          subject: "Sambalpur Wushu District Association — Password Recovery Code",
          text: [
            `Hello ${admin.name} (${admin.roleName}),`,
            "",
            `Your 6-digit password recovery code is: ${recoveryCode}`,
            "This recovery code and link expire in 15 minutes.",
            "",
            `Or open this single-use reset link: ${resetUrl}`,
            "",
            "If you did not request a password reset, you can safely ignore this email.",
          ].join("\n"),
          html: `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
            <h2 style="margin:0 0 8px;color:#142d4e;">Sambalpur Wushu District Association</h2>
            <p style="margin:0 0 16px;color:#475569;">Hello <strong>${admin.name}</strong> (${admin.roleName}),</p>
            <p style="margin:0 0 12px;color:#1e293b;">Use the 6-digit recovery code below within <strong>15 minutes</strong> to reset your password:</p>
            <div style="margin:16px 0;padding:16px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#142d4e;background:#edf3fc;border-radius:10px;">${recoveryCode}</div>
            <p style="margin:16px 0;color:#475569;">Or reset directly using this one-time link:</p>
            <p style="margin:0 0 20px;"><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#173b70;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">Reset Password</a></p>
            <p style="margin:0;font-size:12px;color:#64748b;">If you did not request this password reset, you can ignore this message.</p>
          </div>`,
        });
      } catch (err) {
        console.warn(
          "Password reset email delivery failed:",
          err instanceof Error ? err.message : "unknown",
        );
        res.status(502).json({
          error:
            "Unable to deliver recovery email right now. Please verify RESEND_API_KEY and RESEND_FROM in server/.env.",
        });
        return;
      }

      await recordAuditEvent({
        actor: admin,
        action: "auth.password_reset_requested",
        targetType: "auth",
        targetId: admin.id,
        targetLabel: admin.email,
      });
    }

    res.json({
      ok: true,
      message:
        "If an active account exists for that email address, a 6-digit recovery code and reset link have been sent.",
    });
  }),
);

router.post(
  "/reset-password",
  resetPasswordLimiter.middleware,
  wrap(async (req, res) => {
    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const confirmPassword =
      typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";

    if (!token && (!email || !code)) {
      res.status(400).json({ error: "Enter your registered email and 6-digit recovery code." });
      return;
    }
    if (!token && (!EMAIL_RE.test(email) || !/^\d{6}$/.test(code))) {
      res.status(400).json({ error: "Please enter a valid 6-digit recovery code." });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: "New password and confirmation do not match." });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const hashed = hashPassword(newPassword);
    const result = token
      ? await consumePasswordResetToken(token, hashed)
      : await consumePasswordResetCode(email, code, hashed);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }

    res.setHeader("Set-Cookie", formatSessionCookie("", 0));
    await recordAuditEvent({
      actor: result.user,
      action: "auth.password_reset_completed",
      targetType: "auth",
      targetId: result.user.id,
      targetLabel: result.user.email,
    });

    res.json({
      ok: true,
      message: "Password reset complete. You can now sign in with your new password.",
    });
  }),
);

router.post(
  "/accept-invite",
  wrap(async (req, res) => {
    const token = typeof req.body?.token === "string" ? req.body.token.trim() : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const confirmPassword =
      typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";

    if (!token) {
      res.status(400).json({ error: "Activation token is missing." });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: "Password and confirmation do not match." });
      return;
    }
    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      res.status(400).json({ error: strengthErr });
      return;
    }

    const result = await acceptAdminInvite(token, hashPassword(newPassword));
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }

    await recordAuditEvent({
      actor: result.user,
      action: "auth.invite_accepted",
      targetType: "admin",
      targetId: result.user.id,
      targetLabel: result.user.email,
    });

    res.json({
      ok: true,
      message: "Your administrator account is activated. Please sign in to continue.",
    });
  }),
);

export default router;
