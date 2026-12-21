import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { denyIfMustChangePassword, hasPermission, requireAuth } from "../auth/permissions.js";
import {
  createSectionItem,
  deleteSectionItem,
  listAdminSection,
  setSectionItemVisibility,
  updateSectionItem,
} from "../content/store.js";
import { SECTION_PERMISSIONS } from "../content/validators.js";

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function resolveRequiredPermission(req, rules, action) {
  if (action === "create" && req.params.section === "gallery") {
    const isVideo =
      req.body?.type === "videos" ||
      req.body?.kind === "video" ||
      req.body?.mediaType === "video" ||
      Boolean(req.body?.videoUrl);
    if (isVideo && rules.createVideo) return rules.createVideo;
  }
  if (action === "hide") {
    const hidden = Boolean(req.body?.hidden);
    return hidden ? rules.unpublish || rules.hide : rules.publish || rules.hide;
  }
  return rules[action];
}

function checkSectionAction(action) {
  return (req, res, next) => {
    if (denyIfMustChangePassword(req, res, `${req.params.section}:${action}`)) return;
    const rules = SECTION_PERMISSIONS[req.params.section];
    if (!rules) {
      res.status(404).json({ error: "Content section not found." });
      return;
    }
    const required = resolveRequiredPermission(req, rules, action);
    if (!hasPermission(req.user, required)) {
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
      res.status(403).json({ error: `Permission "${required}" is required for this action.` });
      return;
    }
    next();
  };
}

router.use(requireAuth);

router.get(
  "/:section",
  checkSectionAction("view"),
  wrap(async (req, res) => {
    const items = await listAdminSection(req.params.section);
    res.json({ items });
  }),
);

router.post(
  "/:section",
  checkSectionAction("create"),
  wrap(async (req, res) => {
    try {
      const created = await createSectionItem(req.params.section, req.body);
      await recordAuditEvent({
        actor: req.user,
        action: "content.created",
        targetType: "content",
        targetId: String(created.id),
        targetLabel: `${req.params.section}: ${created.title || created.name || created.question || created.id}`,
      });
      res.status(201).json({ item: created });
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
  wrap(async (req, res) => {
    try {
      const updated = await updateSectionItem(req.params.section, req.params.id, req.body);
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
  wrap(async (req, res) => {
    const hidden = Boolean(req.body?.hidden);
    const updated = await setSectionItemVisibility(req.params.section, req.params.id, hidden);
    if (updated === undefined) {
      res.status(404).json({ error: "Record not found." });
      return;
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

router.delete(
  "/:section/:id",
  checkSectionAction("delete"),
  wrap(async (req, res) => {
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
