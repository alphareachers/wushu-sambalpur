import { AdminModel } from "../models/Admin.js";
import { RoleModel } from "../models/Role.js";
import { hashOpaqueToken, hashRecoveryCode, verifyPassword } from "./passwords.js";
import {
  ensureBootstrapped,
  memAdmins,
  memRoles,
  resolveAdminPayload,
  useMongo,
} from "./rbacState.js";

export async function verifyAndLoginAdmin(email, password) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  await ensureBootstrapped();
  if (!normalized || !password) return { ok: false, reason: "invalid_credentials" };

  if (useMongo()) {
    const admin = await AdminModel.findOne({ email: normalized });
    if (!admin || !admin.passwordHash) return { ok: false, reason: "invalid_credentials" };
    if (!verifyPassword(password, admin.passwordHash)) {
      return { ok: false, reason: "invalid_credentials" };
    }
    if (!admin.isActive || admin.status !== "active") {
      return { ok: false, reason: "account_inactive", adminId: String(admin._id) };
    }
    admin.lastLoginAt = new Date();
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return { ok: true, user: resolveAdminPayload(admin, role) };
  }

  const admin = [...memAdmins.values()].find((a) => a.email === normalized);
  if (!admin || !admin.passwordHash) return { ok: false, reason: "invalid_credentials" };
  if (!verifyPassword(password, admin.passwordHash)) {
    return { ok: false, reason: "invalid_credentials" };
  }
  if (!admin.isActive || admin.status !== "active") {
    return { ok: false, reason: "account_inactive", adminId: admin.id };
  }
  admin.lastLoginAt = new Date();
  const role = memRoles.get(String(admin.roleId));
  return { ok: true, user: resolveAdminPayload(admin, role) };
}

export async function verifyAndLoginAdminWithGoogle(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  await ensureBootstrapped();
  if (!normalized) return { ok: false, reason: "not_registered" };

  if (useMongo()) {
    const admin = await AdminModel.findOne({ email: normalized });
    if (!admin) return { ok: false, reason: "not_registered" };
    if (!admin.isActive || admin.status !== "active") {
      return { ok: false, reason: "account_inactive", adminId: String(admin._id) };
    }
    admin.lastLoginAt = new Date();
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return { ok: true, user: resolveAdminPayload(admin, role) };
  }

  const admin = [...memAdmins.values()].find((a) => a.email === normalized);
  if (!admin) return { ok: false, reason: "not_registered" };
  if (!admin.isActive || admin.status !== "active") {
    return { ok: false, reason: "account_inactive", adminId: admin.id };
  }
  admin.lastLoginAt = new Date();
  const role = memRoles.get(String(admin.roleId));
  return { ok: true, user: resolveAdminPayload(admin, role) };
}

export async function verifyAdminCurrentPassword(adminId, currentPassword) {
  if (useMongo()) {
    const admin = await AdminModel.findById(adminId);
    if (!admin || !admin.passwordHash) return false;
    return verifyPassword(currentPassword, admin.passwordHash);
  }
  const admin = memAdmins.get(String(adminId));
  if (!admin || !admin.passwordHash) return false;
  return verifyPassword(currentPassword, admin.passwordHash);
}

export async function changeAdminPassword(adminId, newPasswordHash) {
  const changedAt = new Date();
  if (useMongo()) {
    const admin = await AdminModel.findById(adminId);
    if (!admin) return null;
    admin.passwordHash = newPasswordHash;
    admin.passwordChangedAt = changedAt;
    admin.mustChangePassword = false;
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return resolveAdminPayload(admin, role);
  }
  const admin = memAdmins.get(String(adminId));
  if (!admin) return null;
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = changedAt;
  admin.mustChangePassword = false;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  admin.passwordChangedViaApi = true;
  admin.updatedAt = changedAt;
  const role = memRoles.get(String(admin.roleId));
  return resolveAdminPayload(admin, role);
}

export async function setPasswordResetToken(
  adminId,
  rawToken,
  ttlMs = 15 * 60 * 1000,
  rawCode = "",
) {
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
  if (useMongo()) {
    const existing = await AdminModel.findById(adminId).select("email").lean();
    if (!existing) return false;
    const resetCodeHash = rawCode ? hashRecoveryCode(existing.email, rawCode) : null;
    await AdminModel.findByIdAndUpdate(adminId, {
      resetPasswordTokenHash: tokenHash,
      resetCodeHash,
      resetCodeAttempts: 0,
      resetPasswordExpires: expiresAt,
    });
    return true;
  }
  const admin = memAdmins.get(String(adminId));
  if (!admin) return false;
  admin.resetPasswordTokenHash = tokenHash;
  admin.resetCodeHash = rawCode ? hashRecoveryCode(admin.email, rawCode) : null;
  admin.resetCodeAttempts = 0;
  admin.resetPasswordExpires = expiresAt;
  return true;
}

export async function consumePasswordResetToken(rawToken, newPasswordHash) {
  const tokenHash = hashOpaqueToken(rawToken);
  if (!tokenHash) return { ok: false, error: "Invalid or expired password reset link." };
  const now = new Date();

  if (useMongo()) {
    const admin = await AdminModel.findOne({ resetPasswordTokenHash: tokenHash }).select(
      "+resetPasswordTokenHash",
    );
    if (!admin || !admin.resetPasswordExpires || admin.resetPasswordExpires <= now) {
      return { ok: false, error: "Password reset link is invalid or has expired." };
    }
    if (!admin.isActive || admin.status !== "active") {
      return { ok: false, error: "This administrator account is currently inactive." };
    }
    admin.passwordHash = newPasswordHash;
    admin.passwordChangedAt = now;
    admin.mustChangePassword = false;
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    admin.resetPasswordTokenHash = null;
    admin.resetCodeHash = null;
    admin.resetCodeAttempts = 0;
    admin.resetPasswordExpires = null;
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return { ok: true, user: resolveAdminPayload(admin, role) };
  }

  const admin = [...memAdmins.values()].find((a) => a.resetPasswordTokenHash === tokenHash);
  if (!admin || !admin.resetPasswordExpires || admin.resetPasswordExpires <= now) {
    return { ok: false, error: "Password reset link is invalid or has expired." };
  }
  if (!admin.isActive || admin.status !== "active") {
    return { ok: false, error: "This administrator account is currently inactive." };
  }
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = now;
  admin.mustChangePassword = false;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  admin.passwordChangedViaApi = true;
  admin.resetPasswordTokenHash = null;
  admin.resetCodeHash = null;
  admin.resetCodeAttempts = 0;
  admin.resetPasswordExpires = null;
  admin.updatedAt = now;
  const role = memRoles.get(String(admin.roleId));
  return { ok: true, user: resolveAdminPayload(admin, role) };
}

export async function consumePasswordResetCode(email, rawCode, newPasswordHash) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const trimmedCode = typeof rawCode === "string" ? rawCode.trim() : "";
  if (!normalizedEmail || !/^\d{6}$/.test(trimmedCode)) {
    return { ok: false, error: "Please enter a valid email and 6-digit recovery code." };
  }

  const expectedCodeHash = hashRecoveryCode(normalizedEmail, trimmedCode);
  const now = new Date();

  if (useMongo()) {
    const admin = await AdminModel.findOne({ email: normalizedEmail }).select(
      "+resetCodeHash +resetPasswordTokenHash",
    );
    if (
      !admin ||
      !admin.resetCodeHash ||
      !admin.resetPasswordExpires ||
      admin.resetPasswordExpires <= now
    ) {
      return { ok: false, error: "Recovery code is invalid or has expired." };
    }
    if (!admin.isActive || admin.status !== "active") {
      return { ok: false, error: "This administrator account is currently inactive." };
    }
    if (admin.resetCodeHash !== expectedCodeHash) {
      const nextAttempts = (admin.resetCodeAttempts || 0) + 1;
      if (nextAttempts >= 5) {
        admin.resetCodeHash = null;
        admin.resetPasswordTokenHash = null;
        admin.resetPasswordExpires = null;
        admin.resetCodeAttempts = 0;
        await admin.save();
        return {
          ok: false,
          error: "Too many incorrect recovery code attempts. Please request a new code.",
        };
      }
      admin.resetCodeAttempts = nextAttempts;
      await admin.save();
      return { ok: false, error: "Recovery code is incorrect." };
    }
    admin.passwordHash = newPasswordHash;
    admin.passwordChangedAt = now;
    admin.mustChangePassword = false;
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    admin.resetPasswordTokenHash = null;
    admin.resetCodeHash = null;
    admin.resetCodeAttempts = 0;
    admin.resetPasswordExpires = null;
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return { ok: true, user: resolveAdminPayload(admin, role) };
  }

  const admin = [...memAdmins.values()].find((a) => a.email === normalizedEmail);
  if (
    !admin ||
    !admin.resetCodeHash ||
    !admin.resetPasswordExpires ||
    admin.resetPasswordExpires <= now
  ) {
    return { ok: false, error: "Recovery code is invalid or has expired." };
  }
  if (!admin.isActive || admin.status !== "active") {
    return { ok: false, error: "This administrator account is currently inactive." };
  }
  if (admin.resetCodeHash !== expectedCodeHash) {
    const nextAttempts = (admin.resetCodeAttempts || 0) + 1;
    if (nextAttempts >= 5) {
      admin.resetCodeHash = null;
      admin.resetPasswordTokenHash = null;
      admin.resetPasswordExpires = null;
      admin.resetCodeAttempts = 0;
      return {
        ok: false,
        error: "Too many incorrect recovery code attempts. Please request a new code.",
      };
    }
    admin.resetCodeAttempts = nextAttempts;
    return { ok: false, error: "Recovery code is incorrect." };
  }
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = now;
  admin.mustChangePassword = false;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  admin.passwordChangedViaApi = true;
  admin.resetPasswordTokenHash = null;
  admin.resetCodeHash = null;
  admin.resetCodeAttempts = 0;
  admin.resetPasswordExpires = null;
  admin.updatedAt = now;
  const role = memRoles.get(String(admin.roleId));
  return { ok: true, user: resolveAdminPayload(admin, role) };
}

export async function acceptAdminInvite(rawToken, newPasswordHash) {
  const tokenHash = hashOpaqueToken(rawToken);
  if (!tokenHash) return { ok: false, error: "Invalid account activation link." };
  const now = new Date();

  if (useMongo()) {
    const admin = await AdminModel.findOne({ inviteTokenHash: tokenHash }).select(
      "+inviteTokenHash",
    );
    if (!admin || !admin.inviteTokenExpires || admin.inviteTokenExpires <= now) {
      return { ok: false, error: "Account activation link is invalid or has expired." };
    }
    admin.passwordHash = newPasswordHash;
    admin.passwordChangedAt = now;
    admin.mustChangePassword = false;
    admin.isActive = true;
    admin.status = "active";
    admin.inviteTokenHash = null;
    admin.inviteTokenExpires = null;
    await admin.save();
    const role = await RoleModel.findById(admin.roleId).lean();
    return { ok: true, user: resolveAdminPayload(admin, role) };
  }

  const admin = [...memAdmins.values()].find((a) => a.inviteTokenHash === tokenHash);
  if (!admin || !admin.inviteTokenExpires || admin.inviteTokenExpires <= now) {
    return { ok: false, error: "Account activation link is invalid or has expired." };
  }
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = now;
  admin.mustChangePassword = false;
  admin.isActive = true;
  admin.status = "active";
  admin.inviteTokenHash = null;
  admin.inviteTokenExpires = null;
  admin.updatedAt = now;
  const role = memRoles.get(String(admin.roleId));
  return { ok: true, user: resolveAdminPayload(admin, role) };
}
