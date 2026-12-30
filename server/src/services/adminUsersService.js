import { recordAuditEvent } from "../auth/auditLogger.js";
import { isMailerConfigured, sendAuthEmail } from "../emails/mailer.js";
import { generateSecureToken, hashPassword, validateDirectPassword } from "../auth/passwords.js";
import { canGrant, hasPermission } from "../auth/permissions.js";
import {
  createAdminAccount,
  deleteAdminAccount,
  getResolvedAdminById,
  getRoleById,
  listAdmins,
  refreshInviteToken,
  updateAdminAccount,
} from "./rbac/rbacStore.js";
import { getClientUrl } from "../config/env.js";
import {
  buildAdminEmailChangedEmail,
  buildAdminInviteEmail,
} from "../emails/adminAccountEmails.js";
import logger from "../utils/logger.js";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

async function dispatchInviteEmail(admin, rawToken) {
  if (!isMailerConfigured()) {
    logger.warn("Invite email skipped: email provider credentials are not configured.");
    return {
      sent: false,
      notice: "Account created, but email delivery is currently unavailable.",
    };
  }
  const inviteUrl = `${getClientUrl()}/activate-account?token=${encodeURIComponent(rawToken)}`;
  await sendAuthEmail(buildAdminInviteEmail({ admin, inviteUrl }));
  return { sent: true, notice: "Activation link sent to the administrator email address." };
}

export async function listVisibleAdmins({ query, actor }) {
  const search = typeof query?.search === "string" ? query.search : "";
  const roleId = typeof query?.roleId === "string" ? query.roleId : "";
  const status = typeof query?.status === "string" ? query.status : "";
  const items = await listAdmins({
    search,
    roleId,
    status,
    includeSuperAdmin: Boolean(actor.isSuperAdmin),
  });
  return { items };
}

export async function createAdminAccountService({ body = {}, actor }) {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const roleId = typeof body.roleId === "string" ? body.roleId.trim() : "";
  const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
  const useDirectPassword = typeof body.password === "string" && body.password.length > 0;

  if (!name || name.length < 2) {
    return { status: 400, payload: { error: "Full name is required (minimum 2 characters)." } };
  }
  if (!EMAIL_RE.test(email)) {
    return { status: 400, payload: { error: "Please enter a valid email address." } };
  }
  if (!roleId) {
    return { status: 400, payload: { error: "Assigned role is required." } };
  }

  const requestedRole = await getRoleById(roleId);
  if (!requestedRole) {
    return { status: 400, payload: { error: "Selected role does not exist." } };
  }
  if (requestedRole.isSuperAdmin && !actor.isSuperAdmin) {
    return {
      status: 403,
      payload: {
        error: "Only Platform Admin (Super Admin) can create or assign a Platform Admin account.",
      },
    };
  }
  if (!canGrant(actor, requestedRole.permissions)) {
    return {
      status: 403,
      payload: {
        error: "You cannot assign a role containing permissions that you do not hold yourself.",
      },
    };
  }

  let passwordHash = null;
  if (useDirectPassword) {
    const passErr = validateDirectPassword(body.password, body.confirmPassword);
    if (passErr) {
      return { status: 400, payload: { error: passErr } };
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
    return { status: created.status, payload: { error: created.error } };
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
    actor,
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

  return {
    status: 201,
    payload: {
      item: created.admin,
      inviteSent: inviteStatus.sent,
      message: inviteStatus.notice,
    },
  };
}

function hasStrictAuthorityOverTarget(actor, target) {
  if (actor.isSuperAdmin) return true;
  if (target.isSuperAdmin) return false;
  if (target.id === actor.id) return true;
  if (target.roleId && actor.roleId && target.roleId === actor.roleId) return false;
  return canGrant(actor, target.permissions) && !canGrant(target, actor.permissions);
}

export async function resendAdminInviteService({ id, actor }) {
  const target = await getResolvedAdminById(id);
  if (!target) {
    return { status: 404, payload: { error: "Administrator account not found." } };
  }
  if (target.isSuperAdmin && !actor.isSuperAdmin) {
    return {
      status: 403,
      payload: { error: "Only Platform Admin can manage Platform Admin invites." },
    };
  }
  if (!hasStrictAuthorityOverTarget(actor, target)) {
    return {
      status: 403,
      payload: {
        error: "You cannot manage an account whose role holds equal or higher permissions.",
      },
    };
  }
  if (target.status === "active") {
    return { status: 400, payload: { error: "This administrator account is already active." } };
  }
  if (!isMailerConfigured()) {
    logger.warn("Resend invite skipped: email provider is not configured.");
    return { status: 503, payload: { error: "Email delivery service is currently unavailable." } };
  }

  const rawToken = generateSecureToken();
  const refreshed = await refreshInviteToken(target.id, rawToken);
  const inviteStatus = await dispatchInviteEmail(refreshed, rawToken);

  await recordAuditEvent({
    actor,
    action: "admin.invite_resent",
    targetType: "admin",
    targetId: target.id,
    targetLabel: target.email,
  });

  return {
    status: 200,
    payload: { ok: true, inviteSent: inviteStatus.sent, message: inviteStatus.notice },
  };
}

async function validateRoleAndStatusChanges(existing, body, actor) {
  const wantsRoleChange =
    typeof body.roleId === "string" && body.roleId.trim() && body.roleId.trim() !== existing.roleId;
  const wantsActiveToggle =
    typeof body.isActive === "boolean" && body.isActive !== existing.isActive;

  if (existing.isSuperAdmin && !actor.isSuperAdmin) {
    return {
      errorStatus: 403,
      errorMessage: "Only Platform Admin (Super Admin) can modify a Platform Admin account.",
    };
  }
  if (existing.id !== actor.id && !hasStrictAuthorityOverTarget(actor, existing)) {
    return {
      errorStatus: 403,
      errorMessage:
        "You cannot modify an account whose role holds equal or higher permissions than yours.",
    };
  }

  if (wantsRoleChange) {
    if (!hasPermission(actor, "admins.assign_role")) {
      return { errorStatus: 403, errorMessage: "Missing permission: admins.assign_role" };
    }
    if (existing.id === actor.id) {
      return { errorStatus: 403, errorMessage: "Administrators cannot reassign their own role." };
    }
    const nextRole = await getRoleById(body.roleId.trim());
    if (!nextRole) {
      return { errorStatus: 400, errorMessage: "Assigned role does not exist." };
    }
    if (nextRole.isSuperAdmin && !actor.isSuperAdmin) {
      return {
        errorStatus: 403,
        errorMessage: "Only Platform Admin (Super Admin) can assign the Platform Admin role.",
      };
    }
    if (!canGrant(actor, nextRole.permissions)) {
      return {
        errorStatus: 403,
        errorMessage:
          "You cannot assign a role containing permissions that you do not hold yourself.",
      };
    }
  }

  if (wantsActiveToggle) {
    if (!hasPermission(actor, "admins.deactivate")) {
      return { errorStatus: 403, errorMessage: "Missing permission: admins.deactivate" };
    }
    if (existing.id === actor.id && !body.isActive) {
      return {
        errorStatus: 400,
        errorMessage: "You cannot deactivate your own active session account.",
      };
    }
    if (existing.isSuperAdmin && !actor.isSuperAdmin) {
      return {
        errorStatus: 403,
        errorMessage: "Non-Super Admins cannot modify a Super Admin account.",
      };
    }
  }

  return { wantsRoleChange, wantsActiveToggle };
}

export async function updateAdminAccountService({ id, body = {}, actor }) {
  const existing = await getResolvedAdminById(id);
  if (!existing) {
    return { status: 404, payload: { error: "Administrator account not found." } };
  }

  const check = await validateRoleAndStatusChanges(existing, body, actor);
  if (check.errorStatus) {
    return { status: check.errorStatus, payload: { error: check.errorMessage } };
  }

  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined;
  if (email !== undefined && !EMAIL_RE.test(email)) {
    return { status: 400, payload: { error: "Please enter a valid email address." } };
  }

  const updated = await updateAdminAccount(existing.id, {
    name,
    email,
    roleId: check.wantsRoleChange ? body.roleId.trim() : undefined,
    isActive: typeof body.isActive === "boolean" ? body.isActive : undefined,
  });
  if (!updated.ok) {
    return { status: updated.status, payload: { error: updated.error } };
  }

  const emailWasChanged = updated.previous.email !== updated.admin.email;
  if (emailWasChanged && isMailerConfigured()) {
    try {
      await sendAuthEmail(
        buildAdminEmailChangedEmail({
          previous: updated.previous,
          updated: updated.admin,
          actor,
        }),
      );
    } catch (err) {
      logger.warn(
        { reason: err instanceof Error ? err.message : "unknown" },
        "Email-change security alert delivery failed",
      );
    }
  }

  const auditAction = check.wantsRoleChange
    ? "admin.role_changed"
    : check.wantsActiveToggle
      ? updated.admin.isActive
        ? "admin.activated"
        : "admin.deactivated"
      : "admin.updated";

  await recordAuditEvent({
    actor,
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

  return { status: 200, payload: { item: updated.admin } };
}

export async function deleteAdminAccountService({ id, actor }) {
  const target = await getResolvedAdminById(id);
  if (target?.isSuperAdmin && !actor.isSuperAdmin) {
    return {
      status: 403,
      payload: { error: "Only Platform Admin (Super Admin) can delete a Platform Admin account." },
    };
  }
  if (target && target.id !== actor.id && !hasStrictAuthorityOverTarget(actor, target)) {
    return {
      status: 403,
      payload: {
        error: "You cannot delete an account whose role holds equal or higher permissions.",
      },
    };
  }

  const result = await deleteAdminAccount(id, actor.id);
  if (!result.ok) {
    return { status: result.status, payload: { error: result.error } };
  }

  await recordAuditEvent({
    actor,
    action: "admin.deleted",
    targetType: "admin",
    targetId: result.deleted.id,
    targetLabel: result.deleted.email,
    metadata: { roleName: result.deleted.roleName },
  });

  return { status: 200, payload: { ok: true, id: result.deleted.id } };
}
