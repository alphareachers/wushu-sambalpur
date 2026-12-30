import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { PERMISSION_CATEGORIES, SUPER_ADMIN_GUARDED_IDS } from "../auth/permissionRegistry.js";
import {
  canGrant,
  requireAuth,
  requirePermission,
  requireSuperAdmin,
} from "../auth/permissions.js";
import {
  listPermissionsWithRoles,
  setRolesForPermission,
  updatePermissionMetadata,
} from "../services/rbac/rbacStore.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("permissions.view"),
  asyncHandler(async (req, res) => {
    const includeSuper = Boolean(req.user.isSuperAdmin);
    const items = await listPermissionsWithRoles({ includeSuperAdmin: includeSuper });
    const visibleCategories = includeSuper
      ? PERMISSION_CATEGORIES
      : PERMISSION_CATEGORIES.filter((cat) => items.some((i) => i.category === cat));
    res.json({ categories: visibleCategories, items });
  }),
);

router.patch(
  "/:key/meta",
  requireAuth,
  requireSuperAdmin,
  requirePermission("permissions.edit_meta"),
  asyncHandler(async (req, res) => {
    const result = await updatePermissionMetadata(req.params.key, {
      name: req.body?.name,
      description: req.body?.description,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "permission.meta_updated",
      targetType: "permission",
      targetId: req.params.key,
      targetLabel: result.permission.name,
    });

    res.json({ item: result.permission });
  }),
);

router.put(
  "/:key/roles",
  requireAuth,
  requirePermission("permissions.assign"),
  requirePermission("permissions.remove"),
  asyncHandler(async (req, res) => {
    if (SUPER_ADMIN_GUARDED_IDS.has(req.params.key) && !req.user.isSuperAdmin) {
      res.status(403).json({
        error: "Only Platform Admin can assign or remove protected system permissions.",
      });
      return;
    }
    if (!canGrant(req.user, [req.params.key])) {
      res.status(403).json({
        error: "You cannot assign or remove a permission that you do not hold yourself.",
      });
      return;
    }
    const result = await setRolesForPermission(req.params.key, req.body?.roleIds, {
      preserveSuperAdmin: !req.user.isSuperAdmin,
      preserveSystemRoles: !req.user.isSuperAdmin,
      callerRoleId: req.user.isSuperAdmin ? "" : req.user.roleId,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    for (const change of result.changes) {
      await recordAuditEvent({
        actor: req.user,
        action: change.action === "assigned" ? "permission.assigned" : "permission.removed",
        targetType: "permission",
        targetId: req.params.key,
        targetLabel: `${req.params.key} -> ${change.roleName}`,
        metadata: { roleId: change.roleId, roleName: change.roleName },
      });
    }

    res.json({ ok: true, key: result.key, changes: result.changes });
  }),
);

export default router;
