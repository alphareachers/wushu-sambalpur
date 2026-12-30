import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import {
  createSectionItem,
  deleteSectionItem,
  listAdminSection,
  setSectionItemNoticeDisplay,
  setSectionItemVisibility,
  updateSectionItem,
} from "../content/store.js";
import {
  annotatePendingTestimonials,
  clearTestimonialPendingState,
} from "../content/testimonialStore.js";
import { NOTICE_DISPLAY_MODES, SECTION_PERMISSIONS } from "../content/validators.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();

function hasGalleryVideoPayload(body) {
  if (!body || typeof body !== "object") return false;
  if (
    body.type === "videos" ||
    body.kind === "video" ||
    body.mediaType === "video" ||
    Boolean(body.videoUrl) ||
    body.image?.kind === "video"
  ) {
    return true;
  }
  return Array.isArray(body.media) && body.media.some((item) => item?.kind === "video");
}

function resolveRequiredPermissions(req, rules, action) {
  if (req.params.section === "gallery" && (action === "create" || action === "edit")) {
    const base = rules[action];
    if (hasGalleryVideoPayload(req.body)) {
      return action === "edit" ? [base, rules.createVideo] : [rules.createVideo];
    }
    return [base];
  }
  if (action === "hide") {
    const hidden = Boolean(req.body?.hidden);
    return [hidden ? rules.unpublish || rules.hide : rules.publish || rules.hide];
  }
  return [rules[action]];
}

function checkSectionAction(action) {
  return (req, res, next) => {
    if (denyIfMustChangePassword(req, res, `${req.params.section}:${action}`)) return;
    const rules = SECTION_PERMISSIONS[req.params.section];
    if (!rules) {
      res.status(404).json({ error: "Content section not found." });
      return;
    }
    const requiredList = resolveRequiredPermissions(req, rules, action);
    const missing = requiredList.find((perm) => !hasPermission(req.user, perm));
    if (missing) {
      void recordAuditEvent({
        actor: req.user,
        action: "auth.permission_denied",
        targetType: "security",
        targetId: missing,
        targetLabel: `${req.params.section}:${missing}`,
        metadata: {
          method: req.method,
          path: req.originalUrl,
          roleName: req.user.roleName,
        },
      });
      res.status(403).json({ error: `Permission "${missing}" is required for this action.` });
      return;
    }
    next();
  };
}

router.use(requireAuth);

router.get(
  "/:section",
  checkSectionAction("view"),
  asyncHandler(async (req, res) => {
    const items = await listAdminSection(req.params.section);
    res.json({
      items: req.params.section === "testimonials" ? annotatePendingTestimonials(items) : items,
    });
  }),
);

function enforceNoticePermission(req, res, required = "notices.manage") {
  if (hasPermission(req.user, required)) return true;
  void recordAuditEvent({
    actor: req.user,
    action: "auth.permission_denied",
    targetType: "security",
    targetId: required,
    targetLabel: `${req.params.section}:${required}`,
    metadata: {
      method: req.method,
      path: req.originalUrl,
      roleName: req.user.roleName,
    },
  });
  res
    .status(403)
    .json({ error: `Permission "${required}" is required to customize the Notice section.` });
  return false;
}

function blockAdminTestimonialMutation(req, res, action) {
  if (req.params.section !== "testimonials") return false;
  void recordAuditEvent({
    actor: req.user,
    action: "auth.permission_denied",
    targetType: "security",
    targetId: `testimonials.${action}`,
    targetLabel: `testimonials:${action}`,
    metadata: {
      method: req.method,
      path: req.originalUrl,
      roleName: req.user?.roleName || "",
    },
  });
  res.status(403).json({
    error:
      "Visitor testimonials cannot be created or edited by admins. Review submissions and use Approve, Hide, or Delete.",
  });
  return true;
}

router.post(
  "/:section",
  checkSectionAction("create"),
  asyncHandler(async (req, res) => {
    if (blockAdminTestimonialMutation(req, res, "create")) return;
    const isNoticeSection = req.params.section === "news" || req.params.section === "events";
    if (
      isNoticeSection &&
      req.body &&
      Object.hasOwn(req.body, "noticeDisplay") &&
      req.body.noticeDisplay !== "auto" &&
      !enforceNoticePermission(req, res)
    ) {
      return;
    }
    try {
      const publishPerm = SECTION_PERMISSIONS[req.params.section]?.publish;
      const savedAsDraft = Boolean(publishPerm && !hasPermission(req.user, publishPerm));
      const created = await createSectionItem(req.params.section, req.body, {
        initialHidden: savedAsDraft,
        isDraft: savedAsDraft,
      });
      await recordAuditEvent({
        actor: req.user,
        action: "content.created",
        targetType: "content",
        targetId: String(created.id),
        targetLabel: `${req.params.section}: ${created.title || created.name || created.question || created.id}`,
        metadata: savedAsDraft ? { savedAsDraft: true } : {},
      });
      res.status(201).json({
        item: created,
        savedAsDraft,
        ...(savedAsDraft
          ? { message: "Saved as draft. Someone with Publish rights must show it." }
          : {}),
      });
    } catch (err) {
      if (typeof err?.status === "number") throw err;
      if (err instanceof Error && err.message) {
        res.status(400).json({ error: err.message });
        return;
      }
      throw err;
    }
  }),
);

router.put(
  "/:section/:id",
  checkSectionAction("edit"),
  asyncHandler(async (req, res) => {
    if (blockAdminTestimonialMutation(req, res, "edit")) return;
    const isNoticeSection = req.params.section === "news" || req.params.section === "events";
    const hasNoticeField = Boolean(req.body && Object.hasOwn(req.body, "noticeDisplay"));
    const canManageNotices = hasPermission(req.user, "notices.manage");
    if (
      isNoticeSection &&
      hasNoticeField &&
      !canManageNotices &&
      !enforceNoticePermission(req, res)
    ) {
      return;
    }
    try {
      const updated = await updateSectionItem(req.params.section, req.params.id, req.body, {
        preserveNoticeDisplay: isNoticeSection && !hasNoticeField,
      });
      if (updated === undefined) {
        res.status(404).json({ error: "Record not found." });
        return;
      }
      await recordAuditEvent({
        actor: req.user,
        action: "content.updated",
        targetType: "content",
        targetId: req.params.id,
        targetLabel: `${req.params.section}: ${updated.title || updated.name || updated.question || req.params.id}`,
      });
      res.json({ item: updated });
    } catch (err) {
      if (typeof err?.status === "number") throw err;
      if (err instanceof Error && err.message) {
        res.status(400).json({ error: err.message });
        return;
      }
      throw err;
    }
  }),
);

router.patch(
  "/:section/:id/visibility",
  checkSectionAction("hide"),
  asyncHandler(async (req, res) => {
    const hidden = Boolean(req.body?.hidden);
    const updated = await setSectionItemVisibility(req.params.section, req.params.id, hidden);
    if (updated === undefined) {
      res.status(404).json({ error: "Record not found." });
      return;
    }
    if (req.params.section === "testimonials" && !hidden) {
      await clearTestimonialPendingState(updated.id);
    }
    await recordAuditEvent({
      actor: req.user,
      action: hidden ? "content.unpublished" : "content.published",
      targetType: "content",
      targetId: req.params.id,
      targetLabel: `${req.params.section}: ${req.params.id}`,
      metadata: { hidden },
    });
    res.json({ item: updated });
  }),
);

router.patch(
  "/:section/:id/notice",
  asyncHandler(async (req, res) => {
    if (denyIfMustChangePassword(req, res, `${req.params.section}:notice`)) return;
    if (req.params.section !== "news" && req.params.section !== "events") {
      res
        .status(400)
        .json({ error: "Notice section customization applies only to news and events." });
      return;
    }
    if (!enforceNoticePermission(req, res)) return;
    const rawMode = req.body?.noticeDisplay;
    if (typeof rawMode !== "string" || !NOTICE_DISPLAY_MODES.has(rawMode)) {
      res.status(400).json({ error: 'Notice display must be "auto", "show", or "hide".' });
      return;
    }
    const updated = await setSectionItemNoticeDisplay(req.params.section, req.params.id, rawMode);
    if (updated === undefined) {
      res.status(404).json({ error: "Record not found." });
      return;
    }
    await recordAuditEvent({
      actor: req.user,
      action: "content.notice_updated",
      targetType: "content",
      targetId: req.params.id,
      targetLabel: `${req.params.section}: ${updated.title || req.params.id}`,
      metadata: { section: req.params.section, noticeDisplay: rawMode },
    });
    res.json({ item: updated });
  }),
);

router.delete(
  "/:section/:id",
  checkSectionAction("delete"),
  asyncHandler(async (req, res) => {
    const deleted = await deleteSectionItem(req.params.section, req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Record not found." });
      return;
    }
    await recordAuditEvent({
      actor: req.user,
      action: "content.deleted",
      targetType: "content",
      targetId: req.params.id,
      targetLabel: `${req.params.section}: ${req.params.id}`,
    });
    res.json({ ok: true, id: req.params.id });
  }),
);

export default router;
