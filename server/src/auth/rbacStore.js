import mongoose from "mongoose";
import { AdminModel } from "../models/Admin.js";
import { SeedMetaModel } from "../models/ContentRecord.js";
import { PermissionMetaModel } from "../models/PermissionMeta.js";
import { RoleModel } from "../models/Role.js";
import { hashOpaqueToken, hashRecoveryCode, verifyPassword } from "./passwords.js";
import {
  ALL_PERMISSION_IDS,
  PERMISSION_MAP,
  PERMISSION_REGISTRY,
  SUPER_ADMIN_GUARDED_IDS,
  validatePermissionList,
} from "./permissionRegistry.js";

const memRoles = new Map();
const memAdmins = new Map();
const memPermMeta = new Map();
let memRoleSeq = 1;
let memAdminSeq = 1;
let mongoBootstrapped = false;
let mongoBootstrapPromise = null;

function useMongo() {
  if (mongoose.connection.readyState === 1) return true;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
  return false;
}

export function slugifyRoleName(name) {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

function serializeRole(role, assignedCount = 0) {
  return {
    id: String(role._id || role.id),
    name: role.name,
    slug: role.slug,
    description: role.description || "",
    permissions: [...(role.permissions || [])],
    isSystemRole: Boolean(role.isSystemRole),
    isSuperAdmin: Boolean(role.isSuperAdmin),
    assignedCount,
    createdAt: role.createdAt ? new Date(role.createdAt).toISOString() : null,
    updatedAt: role.updatedAt ? new Date(role.updatedAt).toISOString() : null,
  };
}

function resolveAdminPayload(admin, role) {
  const effectivePermissions = role?.isSuperAdmin
    ? [...ALL_PERMISSION_IDS]
    : [...new Set((role?.permissions || []).filter((id) => PERMISSION_MAP.has(id)))];

  return {
    id: String(admin._id || admin.id),
    name: admin.name,
    email: admin.email,
    roleId: role ? String(role._id || role.id) : String(admin.roleId || ""),
    roleName: role?.name || "Unassigned",
    roleSlug: role?.slug || "",
    isSuperAdmin: Boolean(role?.isSuperAdmin),
    isActive: Boolean(admin.isActive),
    status: admin.status || (admin.isActive ? "active" : "inactive"),
    tokenVersion: typeof admin.tokenVersion === "number" ? admin.tokenVersion : 0,
    mustChangePassword: Boolean(admin.mustChangePassword),
    permissions: effectivePermissions,
    passwordChangedAt: admin.passwordChangedAt
      ? new Date(admin.passwordChangedAt).toISOString()
      : null,
    lastLoginAt: admin.lastLoginAt ? new Date(admin.lastLoginAt).toISOString() : null,
    createdAt: admin.createdAt ? new Date(admin.createdAt).toISOString() : null,
    updatedAt: admin.updatedAt ? new Date(admin.updatedAt).toISOString() : null,
  };
}

const DISTRICT_ADMIN_PERMISSIONS = ALL_PERMISSION_IDS.filter(
  (id) => id !== "permissions.edit_meta",
);

export function mergeSystemRolePermissions(existingPermissions, specPermissions, isSuperAdmin) {
  const current = Array.isArray(existingPermissions) ? [...existingPermissions] : [];
  if (!isSuperAdmin) {
    return current;
  }
  const missing = specPermissions.filter((id) => !current.includes(id));
  return missing.length > 0 ? [...current, ...missing] : current;
}

async function ensureMongoRole({ name, slug, description, permissions, isSuperAdmin }) {
  let role = await RoleModel.findOne({ slug });
  if (!role) {
    role = await RoleModel.create({
      name,
      slug,
      description,
      permissions,
      isSystemRole: true,
      isSuperAdmin,
    });
    return role;
  }
  const nextPermissions = mergeSystemRolePermissions(role.permissions, permissions, isSuperAdmin);
  const permsChanged = nextPermissions.length !== role.permissions.length;
  if (permsChanged || role.isSuperAdmin !== isSuperAdmin || !role.isSystemRole) {
    role.permissions = nextPermissions;
    role.isSystemRole = true;
    role.isSuperAdmin = isSuperAdmin;
    await role.save();
  }
  return role;
}

async function seedEnvAdminOnce(metaKey, { email, hash, name, roleId }) {
  if (!email || !hash) return;
  const alreadySeeded = await SeedMetaModel.findOne({ section: metaKey }).lean();
  if (alreadySeeded) return;

  const existing = await AdminModel.findOne({ email });
  if (!existing) {
    await AdminModel.create({
      name,
      email,
      passwordHash: hash,
      roleId,
      isActive: true,
      status: "active",
    });
  }
  await SeedMetaModel.updateOne(
    { section: metaKey },
    { $setOnInsert: { section: metaKey } },
    { upsert: true },
  );
}

function ensureMemRole(now, { name, slug, description, permissions, isSuperAdmin }) {
  let role = [...memRoles.values()].find((r) => r.slug === slug);
  if (!role) {
    const id = `role-${memRoleSeq++}`;
    role = {
      id,
      name,
      slug,
      description,
      permissions: [...permissions],
      isSystemRole: true,
      isSuperAdmin,
      createdAt: now,
      updatedAt: now,
    };
    memRoles.set(id, role);
  } else {
    role.permissions = [...permissions];
    role.isSystemRole = true;
    role.isSuperAdmin = isSuperAdmin;
  }
  return role;
}

function shouldSeedAdminAsDistrictAdmin(superEmail, envEmail) {
  if (process.env.ADMIN_ROLE === "district_admin") return true;
  if (process.env.ADMIN_ROLE === "super_admin") return false;
  if (superEmail && superEmail !== envEmail) return true;
  return process.env.NODE_ENV !== "test";
}

export async function ensureBootstrapped() {
  const superEmail = (process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase();
  const superHash = process.env.SUPER_ADMIN_PASSWORD_HASH || "";
  const superName = (process.env.SUPER_ADMIN_NAME || "Platform IT Admin").trim();

  const envEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const envHash = process.env.ADMIN_PASSWORD_HASH || "";
  const envName = (process.env.ADMIN_NAME || "District Administrator").trim();
  const assignToDistrictRole = shouldSeedAdminAsDistrictAdmin(superEmail, envEmail);

  const superSpec = {
    name: "Super Admin",
    slug: "super_admin",
    description: "IT & Platform infrastructure control (above District Association hierarchy).",
    permissions: [...ALL_PERMISSION_IDS],
    isSuperAdmin: true,
  };
  const districtSpec = {
    name: "District Administrator",
    slug: "district_admin",
    description:
      "District association head managing website content, notices, enquiries, settings, and staff roles.",
    permissions: [...DISTRICT_ADMIN_PERMISSIONS],
    isSuperAdmin: false,
  };

  if (useMongo()) {
    if (mongoBootstrapped) return null;
    if (!mongoBootstrapPromise) {
      mongoBootstrapPromise = (async () => {
        const superRole = await ensureMongoRole(superSpec);
        const districtRole = await ensureMongoRole(districtSpec);

        await seedEnvAdminOnce("auth:env_super_admin", {
          email: superEmail,
          hash: superHash,
          name: superName,
          roleId: superRole._id,
        });

        await seedEnvAdminOnce("auth:env_district_admin", {
          email: envEmail,
          hash: envHash,
          name: envName,
          roleId: assignToDistrictRole ? districtRole._id : superRole._id,
        });

        mongoBootstrapped = true;
        return serializeRole(assignToDistrictRole ? districtRole : superRole, 0);
      })().finally(() => {
        mongoBootstrapPromise = null;
      });
    }
    return mongoBootstrapPromise;
  }

  const now = new Date();
  const superRole = ensureMemRole(now, superSpec);
  const districtRole = ensureMemRole(now, districtSpec);

  if (superEmail && superHash) {
    const existingSuper = [...memAdmins.values()].find((a) => a.email === superEmail);
    if (!existingSuper) {
      const id = `admin-${memAdminSeq++}`;
      memAdmins.set(id, {
        id,
        name: superName,
        email: superEmail,
        passwordHash: superHash,
        roleId: superRole.id,
        isActive: true,
        status: "active",
        tokenVersion: 0,
        passwordChangedAt: null,
        resetPasswordTokenHash: null,
        resetPasswordExpires: null,
        inviteTokenHash: null,
        inviteTokenExpires: null,
        lastLoginAt: null,
        isEnvSeeded: true,
        passwordChangedViaApi: false,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  if (envEmail && envHash) {
    const targetRoleId = assignToDistrictRole ? districtRole.id : superRole.id;
    const existing = [...memAdmins.values()].find((a) => a.email === envEmail);
    if (!existing) {
      const id = `admin-${memAdminSeq++}`;
      memAdmins.set(id, {
        id,
        name: envName,
        email: envEmail,
        passwordHash: envHash,
        roleId: targetRoleId,
        isActive: true,
        status: "active",
        tokenVersion: 0,
        passwordChangedAt: null,
        resetPasswordTokenHash: null,
        resetPasswordExpires: null,
        inviteTokenHash: null,
        inviteTokenExpires: null,
        lastLoginAt: null,
        isEnvSeeded: true,
        passwordChangedViaApi: false,
        createdAt: now,
        updatedAt: now,
      });
    } else if (existing.isEnvSeeded && !existing.passwordChangedViaApi) {
      existing.passwordHash = envHash;
      existing.name = envName;
      existing.roleId = targetRoleId;
    }
  }
  return serializeRole(assignToDistrictRole ? districtRole : superRole, 0);
}

export async function getResolvedAdminById(id) {
  if (!id) return null;
  await ensureBootstrapped();
  if (useMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const admin = await AdminModel.findById(id).lean();
    if (!admin) return null;
    const role = await RoleModel.findById(admin.roleId).lean();
    return resolveAdminPayload(admin, role);
  }
  const admin = memAdmins.get(String(id));
  if (!admin) return null;
  const role = memRoles.get(String(admin.roleId));
  return resolveAdminPayload(admin, role);
}

export async function getResolvedAdminByEmail(email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  if (!normalized) return null;
  await ensureBootstrapped();
  if (useMongo()) {
    const admin = await AdminModel.findOne({ email: normalized }).lean();
    if (!admin) return null;
    const role = await RoleModel.findById(admin.roleId).lean();
    return resolveAdminPayload(admin, role);
  }
  const admin = [...memAdmins.values()].find((a) => a.email === normalized);
  if (!admin) return null;
  const role = memRoles.get(String(admin.roleId));
  return resolveAdminPayload(admin, role);
}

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

async function countActiveSuperAdmins(excludeAdminId = null) {
  await ensureBootstrapped();
  if (useMongo()) {
    const superRoles = await RoleModel.find({ isSuperAdmin: true }).select("_id").lean();
    const roleIds = superRoles.map((r) => r._id);
    if (roleIds.length === 0) return 0;
    const query = {
      roleId: { $in: roleIds },
      isActive: true,
      status: "active",
    };
    if (excludeAdminId && mongoose.isValidObjectId(excludeAdminId)) {
      query._id = { $ne: new mongoose.Types.ObjectId(excludeAdminId) };
    }
    return AdminModel.countDocuments(query);
  }
  const superRoleIds = new Set(
    [...memRoles.values()].filter((r) => r.isSuperAdmin).map((r) => r.id),
  );
  return [...memAdmins.values()].filter(
    (a) =>
      String(a.id) !== String(excludeAdminId || "") &&
      a.isActive &&
      a.status === "active" &&
      superRoleIds.has(String(a.roleId)),
  ).length;
}

export async function listAdmins({
  search = "",
  roleId = "",
  status = "",
  includeSuperAdmin = true,
} = {}) {
  await ensureBootstrapped();
  let admins = [];
  let roleMap = new Map();

  if (useMongo()) {
    const [adminDocs, roleDocs] = await Promise.all([
      AdminModel.find({}).sort({ createdAt: -1 }).lean(),
      RoleModel.find({}).lean(),
    ]);
    roleMap = new Map(roleDocs.map((r) => [String(r._id), r]));
    admins = adminDocs.map((a) => resolveAdminPayload(a, roleMap.get(String(a.roleId))));
  } else {
    roleMap = memRoles;
    admins = [...memAdmins.values()]
      .toSorted((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((a) => resolveAdminPayload(a, roleMap.get(String(a.roleId))));
  }

  const term = search.trim().toLowerCase();
  return admins.filter((item) => {
    if (!includeSuperAdmin && item.isSuperAdmin) return false;
    if (roleId && item.roleId !== roleId) return false;
    if (status && item.status !== status) return false;
    if (!term) return true;
    return (
      item.name.toLowerCase().includes(term) ||
      item.email.toLowerCase().includes(term) ||
      item.roleName.toLowerCase().includes(term)
    );
  });
}

export async function createAdminAccount({
  name,
  email,
  roleId,
  isActive = true,
  passwordHash = null,
  mustChangePassword = false,
  rawInviteToken = "",
  inviteTtlMs = 48 * 60 * 60 * 1000,
}) {
  await ensureBootstrapped();
  const normalizedEmail = String(email || "")
    .trim()
    .toLowerCase();
  const trimmedName = String(name || "").trim();
  const role = await getRoleById(roleId);
  if (!role) return { ok: false, status: 400, error: "Selected role does not exist." };

  const inviteHash = rawInviteToken ? hashOpaqueToken(rawInviteToken) : null;
  const inviteExpires = rawInviteToken ? new Date(Date.now() + inviteTtlMs) : null;
  const initialStatus = passwordHash
    ? isActive
      ? "active"
      : "inactive"
    : isActive
      ? "pending_invite"
      : "inactive";

  if (useMongo()) {
    const dup = await AdminModel.findOne({ email: normalizedEmail }).lean();
    if (dup) {
      return {
        ok: false,
        status: 409,
        error: "An account with this email address is already registered.",
      };
    }
    try {
      const created = await AdminModel.create({
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
        mustChangePassword: Boolean(mustChangePassword),
        roleId: role.id,
        isActive: Boolean(isActive),
        status: initialStatus,
        inviteTokenHash: inviteHash,
        inviteTokenExpires: inviteExpires,
      });
      return { ok: true, admin: resolveAdminPayload(created, role) };
    } catch (err) {
      if (err && typeof err === "object" && "code" in err && err.code === 11000) {
        return {
          ok: false,
          status: 409,
          error: "An account with this email address is already registered.",
        };
      }
      throw err;
    }
  }

  if ([...memAdmins.values()].some((a) => a.email === normalizedEmail)) {
    return {
      ok: false,
      status: 409,
      error: "An account with this email address is already registered.",
    };
  }
  const id = `admin-${memAdminSeq++}`;
  const now = new Date();
  const doc = {
    id,
    name: trimmedName,
    email: normalizedEmail,
    passwordHash,
    mustChangePassword: Boolean(mustChangePassword),
    roleId: role.id,
    isActive: Boolean(isActive),
    status: initialStatus,
    passwordChangedAt: null,
    resetPasswordTokenHash: null,
    resetPasswordExpires: null,
    inviteTokenHash: inviteHash,
    inviteTokenExpires: inviteExpires,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  };
  memAdmins.set(id, doc);
  return { ok: true, admin: resolveAdminPayload(doc, role) };
}

export async function refreshInviteToken(
  adminId,
  rawInviteToken,
  inviteTtlMs = 48 * 60 * 60 * 1000,
) {
  const tokenHash = hashOpaqueToken(rawInviteToken);
  const expires = new Date(Date.now() + inviteTtlMs);
  if (useMongo()) {
    if (!mongoose.isValidObjectId(adminId)) return null;
    const admin = await AdminModel.findByIdAndUpdate(
      adminId,
      { inviteTokenHash: tokenHash, inviteTokenExpires: expires },
      { new: true },
    ).lean();
    if (!admin) return null;
    const role = await RoleModel.findById(admin.roleId).lean();
    return resolveAdminPayload(admin, role);
  }
  const admin = memAdmins.get(String(adminId));
  if (!admin) return null;
  admin.inviteTokenHash = tokenHash;
  admin.inviteTokenExpires = expires;
  admin.updatedAt = new Date();
  return resolveAdminPayload(admin, memRoles.get(String(admin.roleId)));
}

export async function updateAdminAccount(adminId, { name, email, roleId, isActive }) {
  await ensureBootstrapped();
  const current = await getResolvedAdminById(adminId);
  if (!current) return { ok: false, status: 404, error: "Administrator account not found." };

  let nextRole = await getRoleById(roleId || current.roleId);
  if (!nextRole) return { ok: false, status: 400, error: "Assigned role does not exist." };

  const nextActive = typeof isActive === "boolean" ? isActive : current.isActive;
  const losingSuper = current.isSuperAdmin && (!nextRole.isSuperAdmin || !nextActive);
  if (losingSuper) {
    const remaining = await countActiveSuperAdmins(current.id);
    if (remaining < 1) {
      return {
        ok: false,
        status: 409,
        error: "Cannot demote or deactivate the last active Super Admin.",
      };
    }
  }

  const nextEmail = email ? String(email).trim().toLowerCase() : current.email;
  const nextName = name ? String(name).trim() : current.name;

  if (useMongo()) {
    if (nextEmail !== current.email) {
      const dup = await AdminModel.findOne({ email: nextEmail, _id: { $ne: current.id } }).lean();
      if (dup)
        return { ok: false, status: 409, error: "Email is already assigned to another admin." };
    }
    const emailChanged = nextEmail !== current.email;
    const existingDoc = await AdminModel.findById(current.id);
    existingDoc.name = nextName;
    existingDoc.email = nextEmail;
    existingDoc.roleId = nextRole.id;
    existingDoc.isActive = nextActive;
    existingDoc.status = nextActive
      ? existingDoc.passwordHash
        ? "active"
        : "pending_invite"
      : "inactive";
    if (emailChanged) {
      existingDoc.tokenVersion = (existingDoc.tokenVersion || 0) + 1;
    }
    await existingDoc.save();
    return { ok: true, admin: resolveAdminPayload(existingDoc, nextRole), previous: current };
  }

  if (
    nextEmail !== current.email &&
    [...memAdmins.values()].some((a) => a.email === nextEmail && a.id !== current.id)
  ) {
    return { ok: false, status: 409, error: "Email is already assigned to another admin." };
  }
  const emailChanged = nextEmail !== current.email;
  const doc = memAdmins.get(current.id);
  doc.name = nextName;
  doc.email = nextEmail;
  doc.roleId = nextRole.id;
  doc.isActive = nextActive;
  doc.status = nextActive ? (doc.passwordHash ? "active" : "pending_invite") : "inactive";
  if (emailChanged) {
    doc.tokenVersion = (doc.tokenVersion || 0) + 1;
  }
  doc.updatedAt = new Date();
  return { ok: true, admin: resolveAdminPayload(doc, nextRole), previous: current };
}

export async function deleteAdminAccount(adminId, actingAdminId) {
  await ensureBootstrapped();
  const target = await getResolvedAdminById(adminId);
  if (!target) return { ok: false, status: 404, error: "Administrator account not found." };
  if (String(target.id) === String(actingAdminId)) {
    return { ok: false, status: 400, error: "You cannot delete your own active account." };
  }
  if (target.isSuperAdmin && target.isActive && target.status === "active") {
    const remaining = await countActiveSuperAdmins(target.id);
    if (remaining < 1) {
      return { ok: false, status: 409, error: "Cannot delete the last active Super Admin." };
    }
  }
  if (useMongo()) {
    await AdminModel.findByIdAndDelete(target.id);
    return { ok: true, deleted: target };
  }
  memAdmins.delete(target.id);
  return { ok: true, deleted: target };
}

export async function listRoles({ includeSuperAdmin = true } = {}) {
  await ensureBootstrapped();
  let result;
  if (useMongo()) {
    const [roles, admins] = await Promise.all([
      RoleModel.find({}).sort({ isSuperAdmin: -1, name: 1 }).lean(),
      AdminModel.find({}).select("roleId").lean(),
    ]);
    const counts = new Map();
    for (const a of admins) {
      const k = String(a.roleId);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    result = roles.map((r) => serializeRole(r, counts.get(String(r._id)) || 0));
  } else {
    const counts = new Map();
    for (const a of memAdmins.values()) {
      const k = String(a.roleId);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    result = [...memRoles.values()]
      .toSorted(
        (a, b) => Number(b.isSuperAdmin) - Number(a.isSuperAdmin) || a.name.localeCompare(b.name),
      )
      .map((r) => serializeRole(r, counts.get(r.id) || 0));
  }
  return includeSuperAdmin ? result : result.filter((r) => !r.isSuperAdmin);
}

export async function getRoleById(id) {
  await ensureBootstrapped();
  if (!id) return null;
  if (useMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const role = await RoleModel.findById(id).lean();
    if (!role) return null;
    const count = await AdminModel.countDocuments({ roleId: role._id });
    return serializeRole(role, count);
  }
  const role = memRoles.get(String(id));
  if (!role) return null;
  const count = [...memAdmins.values()].filter((a) => String(a.roleId) === role.id).length;
  return serializeRole(role, count);
}

export async function createRoleRecord({ name, description = "", permissions = [] }) {
  await ensureBootstrapped();
  const trimmedName = String(name || "").trim();
  const slug = slugifyRoleName(trimmedName);
  if (!trimmedName || !slug) {
    return { ok: false, status: 400, error: "Role name is required." };
  }
  if (slug === "super_admin" || slug === "district_admin") {
    return { ok: false, status: 400, error: "Cannot duplicate a reserved system role name." };
  }
  const permCheck = validatePermissionList(permissions);
  if (!permCheck.ok) return { ok: false, status: 400, error: permCheck.error };

  if (useMongo()) {
    const dup = await RoleModel.findOne({ $or: [{ slug }, { name: trimmedName }] }).lean();
    if (dup) return { ok: false, status: 409, error: "A role with that name already exists." };
    const created = await RoleModel.create({
      name: trimmedName,
      slug,
      description: String(description || "").trim(),
      permissions: permCheck.permissions,
      isSystemRole: false,
      isSuperAdmin: false,
    });
    return { ok: true, role: serializeRole(created, 0) };
  }

  if (
    [...memRoles.values()].some(
      (r) => r.slug === slug || r.name.toLowerCase() === trimmedName.toLowerCase(),
    )
  ) {
    return { ok: false, status: 409, error: "A role with that name already exists." };
  }
  const id = `role-${memRoleSeq++}`;
  const now = new Date();
  const doc = {
    id,
    name: trimmedName,
    slug,
    description: String(description || "").trim(),
    permissions: permCheck.permissions,
    isSystemRole: false,
    isSuperAdmin: false,
    createdAt: now,
    updatedAt: now,
  };
  memRoles.set(id, doc);
  return { ok: true, role: serializeRole(doc, 0) };
}

export async function updateRoleRecord(roleId, { name, description, permissions }) {
  await ensureBootstrapped();
  const existing = await getRoleById(roleId);
  if (!existing) return { ok: false, status: 404, error: "Role not found." };

  const nextName = typeof name === "string" && name.trim() ? name.trim() : existing.name;
  const nextSlug = existing.isSystemRole ? existing.slug : slugifyRoleName(nextName);
  const nextDesc = typeof description === "string" ? description.trim() : existing.description;

  let nextPermissions = existing.permissions;
  if (permissions !== undefined) {
    const check = validatePermissionList(permissions);
    if (!check.ok) return { ok: false, status: 400, error: check.error };
    if (existing.isSuperAdmin) {
      const missingGuarded = [...SUPER_ADMIN_GUARDED_IDS].some(
        (p) => !check.permissions.includes(p),
      );
      if (missingGuarded || check.permissions.length < ALL_PERMISSION_IDS.length) {
        return {
          ok: false,
          status: 403,
          error: "Super Admin privileges cannot be stripped from the protected Super Admin role.",
        };
      }
    }
    nextPermissions = check.permissions;
  }

  if (existing.isSystemRole && nextName !== existing.name) {
    return { ok: false, status: 403, error: "System role names cannot be altered." };
  }

  if (useMongo()) {
    const dup = await RoleModel.findOne({
      _id: { $ne: existing.id },
      $or: [{ slug: nextSlug }, { name: nextName }],
    }).lean();
    if (dup)
      return { ok: false, status: 409, error: "Another role with that name already exists." };
    const updated = await RoleModel.findByIdAndUpdate(
      existing.id,
      { name: nextName, slug: nextSlug, description: nextDesc, permissions: nextPermissions },
      { new: true },
    ).lean();
    return { ok: true, role: serializeRole(updated, existing.assignedCount), previous: existing };
  }

  if (
    [...memRoles.values()].some(
      (r) =>
        r.id !== existing.id &&
        (r.slug === nextSlug || r.name.toLowerCase() === nextName.toLowerCase()),
    )
  ) {
    return { ok: false, status: 409, error: "Another role with that name already exists." };
  }
  const doc = memRoles.get(existing.id);
  doc.name = nextName;
  doc.slug = nextSlug;
  doc.description = nextDesc;
  doc.permissions = nextPermissions;
  doc.updatedAt = new Date();
  return { ok: true, role: serializeRole(doc, existing.assignedCount), previous: existing };
}

export async function deleteRoleRecord(roleId) {
  await ensureBootstrapped();
  const existing = await getRoleById(roleId);
  if (!existing) return { ok: false, status: 404, error: "Role not found." };
  if (existing.isSystemRole || existing.isSuperAdmin) {
    return { ok: false, status: 403, error: "Protected system roles cannot be deleted." };
  }
  if (existing.assignedCount > 0) {
    return {
      ok: false,
      status: 409,
      error:
        "Cannot delete a role that is still assigned to active or pending admins. Reassign those admins first.",
    };
  }
  if (useMongo()) {
    await RoleModel.findByIdAndDelete(existing.id);
    return { ok: true, deleted: existing };
  }
  memRoles.delete(existing.id);
  return { ok: true, deleted: existing };
}

export async function listPermissionsWithRoles({ includeSuperAdmin = true } = {}) {
  const roles = await listRoles({ includeSuperAdmin });
  const overrideMap = new Map();

  if (useMongo()) {
    const metas = await PermissionMetaModel.find({}).lean();
    for (const m of metas) overrideMap.set(m.key, m);
  } else {
    for (const [k, v] of memPermMeta.entries()) overrideMap.set(k, v);
  }

  const baseList = includeSuperAdmin
    ? PERMISSION_REGISTRY
    : PERMISSION_REGISTRY.filter((perm) => !SUPER_ADMIN_GUARDED_IDS.has(perm.id));

  return baseList.map((perm) => {
    const override = overrideMap.get(perm.id);
    const assignedRoles = roles
      .filter((r) => r.permissions.includes(perm.id))
      .map((r) => ({ id: r.id, name: r.name, isSuperAdmin: r.isSuperAdmin }));
    return {
      id: perm.id,
      name: override?.name || perm.name,
      description: override?.description || perm.description,
      category: perm.category,
      isProtected: perm.isProtected,
      roleCount: assignedRoles.length,
      roles: assignedRoles,
    };
  });
}

export async function updatePermissionMetadata(key, { name, description }) {
  const base = PERMISSION_MAP.get(key);
  if (!base)
    return { ok: false, status: 404, error: "Permission identifier not found in registry." };
  const nextName = typeof name === "string" && name.trim() ? name.trim().slice(0, 100) : base.name;
  const nextDesc =
    typeof description === "string" ? description.trim().slice(0, 300) : base.description;

  if (useMongo()) {
    const doc = await PermissionMetaModel.findOneAndUpdate(
      { key },
      {
        key,
        name: nextName,
        description: nextDesc,
        category: base.category,
        isProtected: base.isProtected,
      },
      { new: true, upsert: true },
    ).lean();
    return { ok: true, permission: { ...base, name: doc.name, description: doc.description } };
  }
  memPermMeta.set(key, { key, name: nextName, description: nextDesc });
  return { ok: true, permission: { ...base, name: nextName, description: nextDesc } };
}

export async function setRolesForPermission(
  key,
  roleIds,
  { preserveSuperAdmin = false, preserveSystemRoles = false, callerRoleId = "" } = {},
) {
  if (!PERMISSION_MAP.has(key)) {
    return { ok: false, status: 404, error: "Permission identifier not found in registry." };
  }
  if (!Array.isArray(roleIds)) {
    return { ok: false, status: 400, error: "roleIds must be an array." };
  }

  const targetSet = new Set(roleIds.map(String));
  const roles = await listRoles({ includeSuperAdmin: !preserveSuperAdmin });
  const changes = [];

  for (const role of roles) {
    if (role.isSuperAdmin && preserveSuperAdmin) continue;
    const currentlyHas = role.permissions.includes(key);
    const shouldHave = targetSet.has(role.id);
    if (currentlyHas === shouldHave) continue;

    if (role.isSuperAdmin && !shouldHave) {
      return {
        ok: false,
        status: 403,
        error: "Cannot remove permissions from the protected Super Admin role.",
      };
    }
    if (preserveSystemRoles && (role.isSystemRole || role.isSuperAdmin)) {
      return {
        ok: false,
        status: 403,
        error: "Only Platform Admin can modify protected system roles.",
      };
    }
    if (callerRoleId && String(role.id) === String(callerRoleId)) {
      return {
        ok: false,
        status: 403,
        error: "You cannot edit the role assigned to your own account.",
      };
    }

    const updatedPerms = shouldHave
      ? [...role.permissions, key]
      : role.permissions.filter((p) => p !== key);
    const res = await updateRoleRecord(role.id, { permissions: updatedPerms });
    if (!res.ok) return res;
    changes.push({
      roleId: role.id,
      roleName: role.name,
      action: shouldHave ? "assigned" : "removed",
    });
  }

  return { ok: true, key, changes };
}

export function resetRbacMemoryForTests() {
  memRoles.clear();
  memAdmins.clear();
  memPermMeta.clear();
  memRoleSeq = 1;
  memAdminSeq = 1;
}
