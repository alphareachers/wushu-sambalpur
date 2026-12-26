import mongoose from "mongoose";
import { AdminModel } from "../models/Admin.js";
import { PermissionMetaModel } from "../models/PermissionMeta.js";
import { RoleModel } from "../models/Role.js";
import {
  ALL_PERMISSION_IDS,
  PERMISSION_MAP,
  PERMISSION_REGISTRY,
  SUPER_ADMIN_GUARDED_IDS,
  validatePermissionList,
} from "./permissionRegistry.js";
import {
  ensureBootstrapped,
  memAdmins,
  memPermMeta,
  memRoles,
  nextMemRoleId,
  serializeRole,
  slugifyRoleName,
  useMongo,
} from "./rbacState.js";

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
  const id = nextMemRoleId();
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
      { returnDocument: "after" },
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
      { returnDocument: "after", upsert: true },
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
