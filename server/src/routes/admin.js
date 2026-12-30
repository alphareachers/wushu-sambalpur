import { Router } from "express";
import mongoose from "mongoose";
import { listAuditLogs } from "../auth/auditLogger.js";
import { isCloudinaryConfigured } from "../services/cloudinaryService.js";
import { isMailerConfigured } from "../emails/mailer.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import { listAdmins, listRoles } from "../services/rbac/rbacStore.js";
import { getEnquiryStats } from "../content/enquiryStore.js";
import { getSectionCounts, listPublicSection } from "../content/store.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { buildAdminMetadataPayload } from "../schemas/index.js";

const router = Router();
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function filterAuditForUser(auditItems, allAdmins, allRoles, includeSuper) {
  if (includeSuper) return auditItems;
  const superIds = new Set(allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.id));
  const superEmails = new Set(
    allAdmins.filter((a) => a.isSuperAdmin).map((a) => a.email.toLowerCase()),
  );
  const superRoleIds = new Set(allRoles.filter((r) => r.isSuperAdmin).map((r) => r.id));
  return auditItems.filter((entry) => {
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
  });
}

function buildActivityTrend(entries, days = 7) {
  const buckets = [];
  const countsByIso = new Map();
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const dt = new Date(now);
    dt.setDate(now.getDate() - i);
    const iso = dt.toISOString().slice(0, 10);
    countsByIso.set(iso, 0);
    buckets.push({ date: iso, label: DAY_LABELS[dt.getDay()], count: 0 });
  }
  for (const entry of entries) {
    const iso = typeof entry.createdAt === "string" ? entry.createdAt.slice(0, 10) : "";
    if (countsByIso.has(iso)) {
      countsByIso.set(iso, (countsByIso.get(iso) || 0) + 1);
    }
  }
  return buckets.map((b) => ({ ...b, count: countsByIso.get(b.date) || 0 }));
}

function summarizeMedals(newsItems) {
  let gold = 0;
  let silver = 0;
  let bronze = 0;
  for (const item of newsItems || []) {
    for (const medal of item.medals || []) {
      if (medal.medal === "Gold") gold += 1;
      else if (medal.medal === "Silver") silver += 1;
      else bronze += 1;
    }
  }
  return { gold, silver, bronze, total: gold + silver + bronze };
}

router.get(
  "/overview",
  requireAuth,
  asyncHandler(async (req, res) => {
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
    const showEnquiries = hasPermission(req.user, "enquiries.view") || includeSuper;
    const showNews = hasPermission(req.user, "news.view") || showAnalytics;

    const [contentCounts, allAdmins, allRoles, auditItems, enquiryStats, publicNews] =
      await Promise.all([
        getSectionCounts(),
        showAnalytics || showAudit ? listAdmins({ includeSuperAdmin: true }) : Promise.resolve([]),
        showAnalytics || showAudit ? listRoles({ includeSuperAdmin: true }) : Promise.resolve([]),
        showAudit ? listAuditLogs({ limit: 80 }) : Promise.resolve([]),
        showEnquiries ? getEnquiryStats() : Promise.resolve(null),
        showNews ? listPublicSection("news") : Promise.resolve([]),
      ]);

    const visibleAdmins = includeSuper ? allAdmins : allAdmins.filter((a) => !a.isSuperAdmin);
    const visibleRoles = includeSuper ? allRoles : allRoles.filter((r) => !r.isSuperAdmin);
    const filteredAudit = showAudit
      ? filterAuditForUser(auditItems, allAdmins, allRoles, includeSuper)
      : [];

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
      enquiryStats,
      medalStats: showNews ? summarizeMedals(publicNews) : null,
      activityTrend: showAudit ? buildActivityTrend(filteredAudit, 7) : [],
      recentActivity: filteredAudit.slice(0, 6),
    });
  }),
);

router.get(
  "/meta",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (denyIfMustChangePassword(req, res, "admin.meta")) return;
    res.json(buildAdminMetadataPayload());
  }),
);

export default router;
