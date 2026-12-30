import { Router } from "express";
import { listAuditLogs } from "../auth/auditLogger.js";
import { requireAuth, requirePermission } from "../auth/permissions.js";
import { listAdmins, listRoles } from "../services/rbac/rbacStore.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("audit.view"),
  asyncHandler(async (req, res) => {
    const action = typeof req.query.action === "string" ? req.query.action : "";
    const targetType = typeof req.query.targetType === "string" ? req.query.targetType : "";
    const search = typeof req.query.search === "string" ? req.query.search : "";
    const limit = Number(req.query.limit || 100);
    const items = await listAuditLogs({ action, targetType, search, limit });

    if (req.user.isSuperAdmin) {
      res.json({ items });
      return;
    }

    const [allAdmins, allRoles] = await Promise.all([listAdmins(), listRoles()]);
    const superAdminIds = new Set(allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.id));
    const superAdminEmails = new Set(
      allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.email.toLowerCase()),
    );
    const superRoleIds = new Set(allRoles.filter((r) => r.isSuperAdmin).map((r) => r.id));

    const visibleItems = items.filter((entry) => {
      if (superAdminIds.has(entry.actorId)) return false;
      if (entry.actorEmail && superAdminEmails.has(entry.actorEmail.toLowerCase())) return false;
      if (
        entry.targetId === "super_admin" ||
        superAdminIds.has(entry.targetId) ||
        superRoleIds.has(entry.targetId)
      ) {
        return false;
      }
      return true;
    });

    res.json({ items: visibleItems });
  }),
);

export default router;
