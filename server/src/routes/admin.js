import { Router } from "express";
import mongoose from "mongoose";
import { listAuditLogs } from "../auth/auditLogger.js";
import { isCloudinaryConfigured } from "../auth/cloudinary.js";
import { isMailerConfigured } from "../auth/mailer.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import { listAdmins, listRoles } from "../auth/rbacStore.js";
import { getSectionCounts } from "../content/store.js";

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get(
  "/overview",
  requireAuth,
  wrap(async (req, res) => {
    if (denyIfMustChangePassword(req, res, "dashboard.overview")) return;
    const canViewDashboard =
      hasPermission(req.user, "dashboard.view") || hasPermission(req.user, "audit.view");
    if (!canViewDashboard) {
      res.status(403).json({ error: "Missing permission to view dashboard overview." });
      return;
    }

    const includeSuper = Boolean(req.user.isSuperAdmin);
    const showAnalytics = hasPermission(req.user, "dashboard.analytics") || includeSuper;
    const showAudit = hasPermission(req.user, "audit.view");

    const [contentCounts, allAdmins, allRoles, auditItems] = await Promise.all([
      getSectionCounts(),
      showAnalytics || showAudit ? listAdmins({ includeSuperAdmin: true }) : Promise.resolve([]),
      showAnalytics || showAudit ? listRoles({ includeSuperAdmin: true }) : Promise.resolve([]),
      showAudit ? listAuditLogs({ limit: 20 }) : Promise.resolve([]),
    ]);

    const visibleAdmins = includeSuper ? allAdmins : allAdmins.filter((a) => !a.isSuperAdmin);
    const visibleRoles = includeSuper ? allRoles : allRoles.filter((r) => !r.isSuperAdmin);

    let recentActivity = [];
    if (showAudit) {
      if (includeSuper) {
        recentActivity = auditItems.slice(0, 6);
      } else {
        const superIds = new Set(allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.id));
        const superEmails = new Set(
          allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.email.toLowerCase()),
        );
        const superRoleIds = new Set(allRoles.filter((r) => r.isSuperAdmin).map((r) => r.id));
        recentActivity = auditItems
          .filter((entry) => {
            if (superIds.has(entry.actorId)) return false;
            if (entry.actorEmail && superEmails.has(entry.actorEmail.toLowerCase())) return false;
            if (
              entry.targetId === "super_admin" ||
              superIds.has(entry.targetId) ||
              superRoleIds.has(entry.targetId)
            ) {
              return false;
            }
            return true;
          })
          .slice(0, 6);
      }
    }

    res.json({
      dbState: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      userEmail: req.user.email,
      roleName: req.user.roleName,
      isSuperAdmin: req.user.isSuperAdmin,
      permissionCount: req.user.permissions.length,
      permissions: req.user.permissions,
      smtpConfigured: isMailerConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
      adminCount: showAnalytics ? visibleAdmins.length : null,
      roleCount: showAnalytics ? visibleRoles.length : null,
      contentCounts,
      recentActivity,
    });
  }),
);

export default router;
