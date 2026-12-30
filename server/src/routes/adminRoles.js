import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { hashPassword, validateDirectPassword } from "../auth/passwords.js";
import { SUPER_ADMIN_GUARDED_IDS } from "../auth/permissionRegistry.js";
import { canGrant, hasPermission, requireAuth, requirePermission } from "../auth/permissions.js";
import {
  createAdminAccount,
  createRoleRecord,
  deleteRoleRecord,
  getResolvedAdminByEmail,
  getRoleById,
  listRoles,
  updateRoleRecord,
} from "../services/rbac/rbacStore.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("roles.view"),
  asyncHandler(async (req, res) => {
    const items = await listRoles({ includeSuperAdmin: Boolean(req.user.isSuperAdmin) });
    res.json({ items });
  }),
);

router.get(
  "/:id",
  requireAuth,
  requirePermission("roles.view"),
  asyncHandler(async (req, res) => {
    const role = await getRoleById(req.params.id);
    if (!role) {
      res.status(404).json({ error: "Role not found." });
      return;
    }
    if (role.isSuperAdmin && !req.user.isSuperAdmin) {
      res.status(403).json({ error: "Insufficient hierarchy level to inspect this role." });
      return;
    }
    res.json({ item: role });
  }),
);

router.post(
  "/",
  requireAuth,
  requirePermission("roles.create"),
  asyncHandler(async (req, res) => {
    const body = req.body ?? {};
    const initialAdmin = body.initialAdmin ?? null;
    const requestedPerms = Array.isArray(body.permissions) ? body.permissions : [];

    if (!req.user.isSuperAdmin && requestedPerms.some((p) => SUPER_ADMIN_GUARDED_IDS.has(p))) {
      res.status(403).json({
        error: "Only Platform Admin can grant protected Admin, Role, or Permission controls.",
      });
      return;
    }
    if (!canGrant(req.user, requestedPerms)) {
      res.status(403).json({
        error: "You cannot create a role with permissions that you do not hold yourself.",
      });
      return;
    }

    if (
      !hasPermission(req.user, "admins.create") ||
      !hasPermission(req.user, "admins.assign_role")
    ) {
      res.status(403).json({
        error: "Missing permission to assign an initial user account for this role.",
      });
      return;
    }

    if (!initialAdmin || typeof initialAdmin !== "object") {
      res.status(400).json({
        error:
          "Creating a role requires assigning a person with a full name, unique email ID, and initial password.",
      });
      return;
    }

    const adminName = typeof initialAdmin.name === "string" ? initialAdmin.name.trim() : "";
    const adminEmail =
      typeof initialAdmin.email === "string" ? initialAdmin.email.trim().toLowerCase() : "";
    if (!adminName || adminName.length < 2) {
      res.status(400).json({ error: "User full name is required (minimum 2 characters)." });
      return;
    }
    if (!EMAIL_RE.test(adminEmail)) {
      res.status(400).json({ error: "Please enter a valid login email address." });
      return;
    }
    const passErr = validateDirectPassword(initialAdmin.password, initialAdmin.confirmPassword);
    if (passErr) {
      res.status(400).json({ error: passErr });
      return;
    }
    const existingEmail = await getResolvedAdminByEmail(adminEmail);
    if (existingEmail) {
      res.status(409).json({
        error:
          "This email address is already registered under an existing role. Every account across all roles must use a unique email ID.",
      });
      return;
    }

    const result = await createRoleRecord({
      name: body.name,
      description: body.description,
      permissions: body.permissions ?? [],
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    const adminResult = await createAdminAccount({
      name: adminName,
      email: adminEmail,
      roleId: result.role.id,
      isActive: true,
      passwordHash: hashPassword(initialAdmin.password),
      mustChangePassword: true,
    });
    if (!adminResult.ok) {
      await deleteRoleRecord(result.role.id);
      res.status(adminResult.status).json({ error: adminResult.error });
      return;
    }
    const createdAdmin = adminResult.admin;
    await recordAuditEvent({
      actor: req.user,
      action: "admin.created",
      targetType: "admin",
      targetId: createdAdmin.id,
      targetLabel: createdAdmin.email,
      metadata: {
        roleName: result.role.name,
        setupMode: "direct_with_role",
        mustChangePassword: true,
      },
    });

    await recordAuditEvent({
      actor: req.user,
      action: "role.created",
      targetType: "role",
      targetId: result.role.id,
      targetLabel: result.role.name,
      metadata: {
        permissionCount: result.role.permissions.length,
        permissions: result.role.permissions,
      },
    });

    const refreshedRole = await getRoleById(result.role.id);
    res.status(201).json({ item: refreshedRole || result.role, createdAdmin });
  }),
);

router.put(
  "/:id",
  requireAuth,
  requirePermission("roles.edit"),
  asyncHandler(async (req, res) => {
    const existing = await getRoleById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: "Role not found." });
      return;
    }
    if ((existing.isSuperAdmin || existing.isSystemRole) && !req.user.isSuperAdmin) {
      res.status(403).json({ error: "Only Platform Admin can modify protected system roles." });
      return;
    }
    if (!req.user.isSuperAdmin && String(existing.id) === String(req.user.roleId)) {
      res.status(403).json({ error: "You cannot edit the role assigned to your own account." });
      return;
    }
    const body = req.body ?? {};
    if (
      !req.user.isSuperAdmin &&
      Array.isArray(body.permissions) &&
      body.permissions.some(
        (p) => SUPER_ADMIN_GUARDED_IDS.has(p) && !existing.permissions.includes(p),
      )
    ) {
      res.status(403).json({
        error: "Only Platform Admin can grant protected Admin, Role, or Permission controls.",
      });
      return;
    }
    if (Array.isArray(body.permissions) && !canGrant(req.user, body.permissions)) {
      res.status(403).json({
        error: "You cannot grant permissions to a role that you do not hold yourself.",
      });
      return;
    }
    const result = await updateRoleRecord(req.params.id, {
      name: body.name,
      description: body.description,
      permissions: body.permissions,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "role.updated",
      targetType: "role",
      targetId: result.role.id,
      targetLabel: result.role.name,
      metadata: {
        previousPermissionCount: result.previous.permissions.length,
        nextPermissionCount: result.role.permissions.length,
        permissions: result.role.permissions,
      },
    });

    res.json({ item: result.role });
  }),
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("roles.delete"),
  asyncHandler(async (req, res) => {
    const existing = await getRoleById(req.params.id);
    if (existing && (existing.isSuperAdmin || existing.isSystemRole) && !req.user.isSuperAdmin) {
      res.status(403).json({ error: "Protected system roles cannot be deleted." });
      return;
    }
    const result = await deleteRoleRecord(req.params.id);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "role.deleted",
      targetType: "role",
      targetId: result.deleted.id,
      targetLabel: result.deleted.name,
    });

    res.json({ ok: true, id: result.deleted.id });
  }),
);

export default router;
