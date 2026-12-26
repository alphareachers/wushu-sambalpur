import mongoose from "mongoose";
import { AdminModel } from "../models/Admin.js";
import { RoleModel } from "../models/Role.js";
import { hashOpaqueToken } from "./passwords.js";
import {
  ensureBootstrapped,
  memAdmins,
  memRoles,
  nextMemAdminId,
  resolveAdminPayload,
  useMongo,
} from "./rbacState.js";
import { getRoleById } from "./rbacRoleStore.js";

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

  return [...memAdmins.values()].filter((a) => {
    if (excludeAdminId && a.id === excludeAdminId) return false;
    const role = memRoles.get(String(a.roleId));
    return Boolean(role?.isSuperAdmin && a.isActive && a.status === "active");
  }).length;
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
  const id = nextMemAdminId();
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
      { returnDocument: "after" },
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

  const nextRole = await getRoleById(roleId || current.roleId);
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
  const emailChanged = nextEmail !== current.email;

  if (useMongo()) {
    if (emailChanged) {
      const dup = await AdminModel.findOne({ email: nextEmail, _id: { $ne: current.id } }).lean();
      if (dup)
        return { ok: false, status: 409, error: "Email is already assigned to another admin." };
    }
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
    emailChanged &&
    [...memAdmins.values()].some((a) => a.email === nextEmail && a.id !== current.id)
  ) {
    return { ok: false, status: 409, error: "Email is already assigned to another admin." };
  }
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
