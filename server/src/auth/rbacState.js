import mongoose from "mongoose";
import { AdminModel } from "../models/Admin.js";
import { SeedMetaModel } from "../models/ContentRecord.js";
import { RoleModel } from "../models/Role.js";
import { ALL_PERMISSION_IDS, PERMISSION_MAP } from "./permissionRegistry.js";

export const memRoles = new Map();
export const memAdmins = new Map();
export const memPermMeta = new Map();
let memRoleSeq = 1;
let memAdminSeq = 1;
let mongoBootstrapped = false;
let mongoBootstrapPromise = null;

export function nextMemRoleId() {
  return `role-${memRoleSeq++}`;
}

export function nextMemAdminId() {
  return `admin-${memAdminSeq++}`;
}

export function useMongo() {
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

export function serializeRole(role, assignedCount = 0) {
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

export function resolveAdminPayload(admin, role) {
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
    const id = nextMemRoleId();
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

function seedMemEnvAdmin(now, { email, hash, name, roleId }) {
  if (!email || !hash) return;
  const existing = [...memAdmins.values()].find((a) => a.email === email);
  if (!existing) {
    const id = nextMemAdminId();
    memAdmins.set(id, {
      id,
      name,
      email,
      passwordHash: hash,
      roleId,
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
    existing.passwordHash = hash;
    existing.name = name;
    existing.roleId = roleId;
  }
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

  seedMemEnvAdmin(now, {
    email: superEmail,
    hash: superHash,
    name: superName,
    roleId: superRole.id,
  });
  seedMemEnvAdmin(now, {
    email: envEmail,
    hash: envHash,
    name: envName,
    roleId: assignToDistrictRole ? districtRole.id : superRole.id,
  });
  return serializeRole(assignToDistrictRole ? districtRole : superRole, 0);
}

export function resetRbacMemoryForTests() {
  memRoles.clear();
  memAdmins.clear();
  memPermMeta.clear();
  memRoleSeq = 1;
  memAdminSeq = 1;
  mongoBootstrapped = false;
  mongoBootstrapPromise = null;
}
