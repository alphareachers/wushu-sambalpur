import { Router } from "express";
import { getClientUrl } from "../config/env.js";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { escapeHtml, isMailerConfigured, sendAuthEmail } from "../emails/mailer.js";
import {
  generateRecoveryCode,
  generateSecureToken,
  hashPassword,
  validatePasswordStrength,
} from "../auth/passwords.js";
import { clientIpKey, createBoundedLimiter } from "../auth/rateLimitStore.js";
import {
  acceptAdminInvite,
  consumePasswordResetCode,
  consumePasswordResetToken,
  getResolvedAdminByEmail,
  setPasswordResetToken,
} from "../services/rbac/rbacStore.js";
import { formatSessionCookie } from "../auth/tokens.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import logger from "../utils/logger.js";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_RESET_ATTEMPTS = 5;
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const GENERIC_RECOVERY_MESSAGE =
  "If an active account exists for that email address, a 6-digit recovery code and reset link have been sent.";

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

export function clearRecoveryRateLimitForTests() {
  void forgotPasswordLimiter.store.resetAll();
  void resetPasswordLimiter.store.resetAll();
}

const router = Router();

router.post(
  "/forgot-password",
  forgotPasswordLimiter.middleware,
  asyncHandler(async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";

    if (!isMailerConfigured()) {
      logger.warn("Password recovery skipped: email provider is not configured.");
      res.status(503).json({
        error: "Password recovery email service is temporarily unavailable.",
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
      const resetUrl = `${getClientUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
      const safeName = escapeHtml(admin.name);
      const safeRoleName = escapeHtml(admin.roleName);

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
            <p style="margin:0 0 16px;color:#475569;">Hello <strong>${safeName}</strong> (${safeRoleName}),</p>
            <p style="margin:0 0 12px;color:#1e293b;">Use the 6-digit recovery code below within <strong>15 minutes</strong> to reset your password:</p>
            <div style="margin:16px 0;padding:16px;text-align:center;font-size:28px;font-weight:800;letter-spacing:8px;color:#142d4e;background:#edf3fc;border-radius:10px;">${recoveryCode}</div>
            <p style="margin:16px 0;color:#475569;">Or reset directly using this one-time link:</p>
            <p style="margin:0 0 20px;"><a href="${resetUrl}" style="display:inline-block;padding:10px 18px;background:#173b70;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">Reset Password</a></p>
            <p style="margin:0;font-size:12px;color:#64748b;">If you did not request this password reset, you can ignore this message.</p>
          </div>`,
        });

        await recordAuditEvent({
          actor: admin,
          action: "auth.password_reset_requested",
          targetType: "auth",
          targetId: admin.id,
          targetLabel: admin.email,
        });
      } catch (err) {
        logger.error(
          { reason: err instanceof Error ? err.message : "unknown" },
          "Password reset email delivery failed",
        );
      }
    }

    res.json({ ok: true, message: GENERIC_RECOVERY_MESSAGE });
  }),
);

router.post(
  "/reset-password",
  resetPasswordLimiter.middleware,
  asyncHandler(async (req, res) => {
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
  asyncHandler(async (req, res) => {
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
