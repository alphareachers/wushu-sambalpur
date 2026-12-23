import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { escapeHtml, isMailerConfigured, sendAuthEmail } from "../auth/mailer.js";
import { generateSecureToken, hashPassword, validateDirectPassword } from "../auth/passwords.js";
import { canGrant, hasPermission, requireAuth, requirePermission } from "../auth/permissions.js";
import {
  createAdminAccount,
  deleteAdminAccount,
  getResolvedAdminById,
  getRoleById,
  listAdmins,
  refreshInviteToken,
  updateAdminAccount,
} from "../auth/rbacStore.js";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const router = Router();

async function dispatchInviteEmail(admin, rawToken) {
  if (!isMailerConfigured()) {
    console.warn("Invite email skipped: email provider credentials are not configured.");
    return {
      sent: false,
      notice: "Account created, but email delivery is currently unavailable.",
    };
  }
  const clientOrigin = (process.env.CLIENT_URL || "http://localhost:5174").replace(/\/+$/, "");
  const inviteUrl = `${clientOrigin}/activate-account?token=${encodeURIComponent(rawToken)}`;
  await sendAuthEmail({
    to: admin.email,
    subject: "Sambalpur Wushu District Association — Admin Account Activation",
    text: `Hello ${admin.name},\n\nYou have been invited as ${admin.roleName} on the Sambalpur Wushu District Association portal.\nSet your password and activate your account using this single-use link (valid for 48 hours):\n${inviteUrl}`,
    html: `<p>Hello ${escapeHtml(admin.name)},</p><p>You have been invited as <strong>${escapeHtml(admin.roleName)}</strong> on the Sambalpur Wushu District Association portal.</p><p><a href="${inviteUrl}">Activate Admin Account</a></p>`,
  });
  return { sent: true, notice: "Activation link sent to the administrator email address." };
}

router.get(
  "/",
  requireAuth,
  requirePermission("admins.view"),
  wrap(async (req, res) => {
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const roleId = typeof req.query.roleId === "string" ? req.query.roleId : "";
    const status = typeof req.query.status === "string" ? req.query.status : "";
    const items = await listAdmins({
      search,
      roleId,
      status,
      includeSuperAdmin: Boolean(req.user.isSuperAdmin),
    });
    res.json({ items });
  }),
);

router.post(
  "/",
  requireAuth,
  requirePermission("admins.create"),
  requirePermission("admins.assign_role"),
  wrap(async (req, res) => {
    const body = req.body ?? {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const roleId = typeof body.roleId === "string" ? body.roleId.trim() : "";
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const useDirectPassword = typeof body.password === "string" && body.password.length > 0;

    if (!name || name.length < 2) {
      res.status(400).json({ error: "Full name is required (minimum 2 characters)." });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }
    if (!roleId) {
      res.status(400).json({ error: "Assigned role is required." });
      return;
    }

    const requestedRole = await getRoleById(roleId);
    if (!requestedRole) {
      res.status(400).json({ error: "Selected role does not exist." });
      return;
    }
    if (requestedRole.isSuperAdmin && !req.user.isSuperAdmin) {
      res.status(403).json({
        error: "Only Platform Admin (Super Admin) can create or assign a Platform Admin account.",
      });
      return;
    }
    if (!canGrant(req.user, requestedRole.permissions)) {
      res.status(403).json({
        error: "You cannot assign a role containing permissions that you do not hold yourself.",
      });
      return;
    }

    let passwordHash = null;
    if (useDirectPassword) {
      const passErr = validateDirectPassword(body.password, body.confirmPassword);
      if (passErr) {
        res.status(400).json({ error: passErr });
        return;
      }
      passwordHash = hashPassword(body.password);
    }

    const rawInviteToken = useDirectPassword ? "" : generateSecureToken();
    const created = await createAdminAccount({
      name,
      email,
      roleId,
      isActive,
      passwordHash,
      mustChangePassword: useDirectPassword,
      rawInviteToken,
    });
    if (!created.ok) {
      res.status(created.status).json({ error: created.error });
      return;
    }

    let inviteStatus = {
      sent: false,
      notice: useDirectPassword
        ? isActive
          ? "Admin account created. They must change their initial password on first login before accessing the dashboard."
          : "Admin account created in inactive status with password saved."
        : "Account created in inactive status.",
    };
    if (!useDirectPassword && isActive) {
      inviteStatus = await dispatchInviteEmail(created.admin, rawInviteToken);
    }

    await recordAuditEvent({
      actor: req.user,
      action: "admin.created",
      targetType: "admin",
      targetId: created.admin.id,
      targetLabel: created.admin.email,
      metadata: {
        roleName: created.admin.roleName,
        isActive,
        setupMode: useDirectPassword ? "direct" : "invite",
        inviteSent: inviteStatus.sent,
      },
    });

    res.status(201).json({
      item: created.admin,
      inviteSent: inviteStatus.sent,
      message: inviteStatus.notice,
    });
  }),
);

router.post(
  "/:id/resend-invite",
  requireAuth,
  requirePermission("admins.create"),
  wrap(async (req, res) => {
    const target = await getResolvedAdminById(req.params.id);
    if (!target) {
      res.status(404).json({ error: "Administrator account not found." });
      return;
    }
    if (target.isSuperAdmin && !req.user.isSuperAdmin) {
      res.status(403).json({ error: "Only Platform Admin can manage Platform Admin invites." });
      return;
    }
    if (!canGrant(req.user, target.permissions)) {
      res.status(403).json({
        error: "You cannot manage an account whose role holds permissions you do not have.",
      });
      return;
    }
    if (target.status === "active") {
      res.status(400).json({ error: "This administrator account is already active." });
      return;
    }
    if (!isMailerConfigured()) {
      console.warn("Resend invite skipped: email provider is not configured.");
      res.status(503).json({
        error: "Email delivery service is currently unavailable.",
      });
      return;
    }
    const rawToken = generateSecureToken();
    const refreshed = await refreshInviteToken(target.id, rawToken);
    const inviteStatus = await dispatchInviteEmail(refreshed, rawToken);

    await recordAuditEvent({
      actor: req.user,
      action: "admin.invite_resent",
      targetType: "admin",
      targetId: target.id,
      targetLabel: target.email,
    });

    res.json({ ok: true, inviteSent: inviteStatus.sent, message: inviteStatus.notice });
  }),
);

router.patch(
  "/:id",
  requireAuth,
  requirePermission("admins.edit"),
  wrap(async (req, res) => {
    const existing = await getResolvedAdminById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Administrator account not found." });
      return;
    }

    const body = req.body ?? {};
    const wantsRoleChange =
      typeof body.roleId === "string" &&
      body.roleId.trim() &&
      body.roleId.trim() !== existing.roleId;
    const wantsActiveToggle =
      typeof body.isActive === "boolean" && body.isActive !== existing.isActive;

    if (existing.isSuperAdmin && !req.user.isSuperAdmin) {
      res.status(403).json({
        error: "Only Platform Admin (Super Admin) can modify a Platform Admin account.",
      });
      return;
    }
    if (existing.id !== req.user.id && !canGrant(req.user, existing.permissions)) {
      res.status(403).json({
        error: "You cannot modify an account whose role contains permissions you do not hold.",
      });
      return;
    }

    if (wantsRoleChange) {
      if (!hasPermission(req.user, "admins.assign_role")) {
        res.status(403).json({ error: "Missing permission: admins.assign_role" });
        return;
      }
      if (existing.id === req.user.id) {
        res.status(403).json({ error: "Administrators cannot reassign their own role." });
        return;
      }
      const nextRole = await getRoleById(body.roleId.trim());
      if (!nextRole) {
        res.status(400).json({ error: "Assigned role does not exist." });
        return;
      }
      if (nextRole.isSuperAdmin && !req.user.isSuperAdmin) {
        res.status(403).json({
          error: "Only Platform Admin (Super Admin) can assign the Platform Admin role.",
        });
        return;
      }
      if (!canGrant(req.user, nextRole.permissions)) {
        res.status(403).json({
          error: "You cannot assign a role containing permissions that you do not hold yourself.",
        });
        return;
      }
    }

    if (wantsActiveToggle) {
      if (!hasPermission(req.user, "admins.deactivate")) {
        res.status(403).json({ error: "Missing permission: admins.deactivate" });
        return;
      }
      if (existing.id === req.user.id && !body.isActive) {
        res.status(400).json({ error: "You cannot deactivate your own active session account." });
        return;
      }
      if (existing.isSuperAdmin && !req.user.isSuperAdmin) {
        res.status(403).json({ error: "Non-Super Admins cannot modify a Super Admin account." });
        return;
      }
    }

    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined;
    if (email !== undefined && !EMAIL_RE.test(email)) {
      res.status(400).json({ error: "Please enter a valid email address." });
      return;
    }

    const updated = await updateAdminAccount(existing.id, {
      name,
      email,
      roleId: wantsRoleChange ? body.roleId.trim() : undefined,
      isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
    });
    if (!updated.ok) {
      res.status(updated.status).json({ error: updated.error });
      return;
    }

    const emailWasChanged = updated.previous.email !== updated.admin.email;
    if (emailWasChanged && isMailerConfigured()) {
      try {
        await sendAuthEmail({
          to: updated.previous.email,
          subject: "Sambalpur Wushu District Association — Sign-in Email Updated",
          text: `Hello ${updated.previous.name},\n\nThe sign-in email for your ${updated.admin.roleName} account was changed from ${updated.previous.email} to ${updated.admin.email} by ${req.user.name}. Active sessions were signed out for security. Contact the administrator immediately if you did not authorize this change.`,
          html: `<p>Hello ${escapeHtml(updated.previous.name)},</p><p>The sign-in email for your <strong>${escapeHtml(updated.admin.roleName)}</strong> account was changed from <code>${escapeHtml(updated.previous.email)}</code> to <code>${escapeHtml(updated.admin.email)}</code> by ${escapeHtml(req.user.name)}.</p><p>All active sessions have been signed out for security. Contact the administrator immediately if you did not authorize this change.</p>`,
        });
      } catch (err) {
        console.warn(
          "Email-change security alert delivery failed:",
          err instanceof Error ? err.message : "unknown",
        );
      }
    }

    const auditAction = wantsRoleChange
      ? "admin.role_changed"
      : wantsActiveToggle
        ? updated.admin.isActive
          ? "admin.activated"
          : "admin.deactivated"
        : "admin.updated";

    await recordAuditEvent({
      actor: req.user,
      action: auditAction,
      targetType: "admin",
      targetId: updated.admin.id,
      targetLabel: updated.admin.email,
      metadata: {
        previousRole: updated.previous.roleName,
        nextRole: updated.admin.roleName,
        isActive: updated.admin.isActive,
      },
    });

    res.json({ item: updated.admin });
  }),
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("admins.delete"),
  wrap(async (req, res) => {
    const target = await getResolvedAdminById(req.params.id);
    if (target?.isSuperAdmin && !req.user.isSuperAdmin) {
      res.status(403).json({
        error: "Only Platform Admin (Super Admin) can delete a Platform Admin account.",
      });
      return;
    }
    if (target && !canGrant(req.user, target.permissions)) {
      res.status(403).json({
        error: "You cannot delete an account whose role holds permissions you do not have.",
      });
      return;
    }
    const result = await deleteAdminAccount(req.params.id, req.user.id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "admin.deleted",
      targetType: "admin",
      targetId: result.deleted.id,
      targetLabel: result.deleted.email,
      metadata: { roleName: result.deleted.roleName },
    });

    res.json({ ok: true, id: result.deleted.id });
  }),
);

export default router;
