import mongoose from "mongoose";
import { requireDb } from "../../config/db.js";
import { AdminModel } from "../../models/Admin.js";
import { RoleModel } from "../../models/Role.js";
import { hashOpaqueToken, hashRecoveryCode, verifyPassword } from "../../auth/passwords.js";
import { ensureBootstrapped, resolveAdminPayload } from "./rbacState.js";

function clearRecoveryState(admin) {
  admin.resetPasswordTokenHash = null;
  admin.resetCodeHash = null;
  admin.resetCodeAttempts = 0;
  admin.resetPasswordExpires = null;
}

async function applyPasswordReset(admin, newPasswordHash, now) {
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = now;
  admin.mustChangePassword = false;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  clearRecoveryState(admin);
  await admin.save();
  const role = await RoleModel.findById(admin.roleId).lean();
  return resolveAdminPayload(admin, role);
}

export async function verifyAndLoginAdmin(email, password) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  requireDb();
  await ensureBootstrapped();
  if (!normalized || !password) return { ok: false, reason: "invalid_credentials" };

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

export async function verifyAndLoginAdminWithGoogle(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  requireDb();
  await ensureBootstrapped();
  if (!normalized) return { ok: false, reason: "not_registered" };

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

export async function verifyAdminCurrentPassword(adminId, currentPassword) {
  requireDb();
  if (!mongoose.isValidObjectId(adminId)) return false;
  const admin = await AdminModel.findById(adminId);
  if (!admin || !admin.passwordHash) return false;
  return verifyPassword(currentPassword, admin.passwordHash);
}

export async function changeAdminPassword(adminId, newPasswordHash) {
  requireDb();
  if (!mongoose.isValidObjectId(adminId)) return null;
  const admin = await AdminModel.findById(adminId);
  if (!admin) return null;
  admin.passwordHash = newPasswordHash;
  admin.passwordChangedAt = new Date();
  admin.mustChangePassword = false;
  admin.tokenVersion = (admin.tokenVersion || 0) + 1;
  await admin.save();
  const role = await RoleModel.findById(admin.roleId).lean();
  return resolveAdminPayload(admin, role);
}

export async function setPasswordResetToken(
  adminId,
  rawToken,
  ttlMs = 15 * 60 * 1000,
  rawCode = "",
) {
  requireDb();
  if (!mongoose.isValidObjectId(adminId)) return false;
  const tokenHash = hashOpaqueToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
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

export async function consumePasswordResetToken(rawToken, newPasswordHash) {
  requireDb();
  const tokenHash = hashOpaqueToken(rawToken);
  if (!tokenHash) return { ok: false, error: "Invalid or expired password reset link." };
  const now = new Date();

  const admin = await AdminModel.findOne({ resetPasswordTokenHash: tokenHash }).select(
    "+resetPasswordTokenHash",
  );
  if (!admin || !admin.resetPasswordExpires || admin.resetPasswordExpires <= now) {
    return { ok: false, error: "Password reset link is invalid or has expired." };
  }
  if (!admin.isActive || admin.status !== "active") {
    return { ok: false, error: "This administrator account is currently inactive." };
  }
  return { ok: true, user: await applyPasswordReset(admin, newPasswordHash, now) };
}

export async function consumePasswordResetCode(email, rawCode, newPasswordHash) {
  requireDb();
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const trimmedCode = typeof rawCode === "string" ? rawCode.trim() : "";
  if (!normalizedEmail || !/^\d{6}$/.test(trimmedCode)) {
    return { ok: false, error: "Please enter a valid email and 6-digit recovery code." };
  }

  const expectedCodeHash = hashRecoveryCode(normalizedEmail, trimmedCode);
  const now = new Date();

  const matched = await AdminModel.findOneAndUpdate(
    {
      email: normalizedEmail,
      resetCodeHash: expectedCodeHash,
      resetPasswordExpires: { $gt: now },
      resetCodeAttempts: { $lt: 5 },
      isActive: true,
      status: "active",
    },
    {
      $set: {
        passwordHash: newPasswordHash,
        passwordChangedAt: now,
        mustChangePassword: false,
        resetPasswordTokenHash: null,
        resetCodeHash: null,
        resetCodeAttempts: 0,
        resetPasswordExpires: null,
      },
      $inc: { tokenVersion: 1 },
    },
    { returnDocument: "after" },
  );

  if (matched) {
    const role = await RoleModel.findById(matched.roleId).lean();
    return { ok: true, user: resolveAdminPayload(matched, role) };
  }

  const incremented = await AdminModel.findOneAndUpdate(
    {
      email: normalizedEmail,
      resetCodeHash: { $ne: null },
      resetPasswordExpires: { $gt: now },
      isActive: true,
      status: "active",
    },
    { $inc: { resetCodeAttempts: 1 } },
    { returnDocument: "after" },
  ).select("_id resetCodeAttempts");

  if (!incremented) {
    const inactive = await AdminModel.findOne({ email: normalizedEmail })
      .select("isActive status resetCodeHash resetPasswordExpires")
      .lean();
    if (
      inactive &&
      inactive.resetCodeHash &&
      inactive.resetPasswordExpires &&
      inactive.resetPasswordExpires > now &&
      (!inactive.isActive || inactive.status !== "active")
    ) {
      return { ok: false, error: "This administrator account is currently inactive." };
    }
    return { ok: false, error: "Recovery code is invalid or has expired." };
  }

  if (incremented.resetCodeAttempts >= 5) {
    await AdminModel.updateOne(
      { _id: incremented._id, resetCodeAttempts: { $gte: 5 } },
      {
        $set: {
          resetPasswordTokenHash: null,
          resetCodeHash: null,
          resetCodeAttempts: 0,
          resetPasswordExpires: null,
        },
      },
    );
    return {
      ok: false,
      error: "Too many incorrect recovery code attempts. Please request a new code.",
    };
  }

  return { ok: false, error: "Recovery code is incorrect." };
}

export async function acceptAdminInvite(rawToken, newPasswordHash) {
  requireDb();
  const tokenHash = hashOpaqueToken(rawToken);
  if (!tokenHash) return { ok: false, error: "Invalid account activation link." };
  const now = new Date();

  const admin = await AdminModel.findOne({ inviteTokenHash: tokenHash }).select("+inviteTokenHash");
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
