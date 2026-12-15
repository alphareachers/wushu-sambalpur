import { Router } from "express";
import { hasPermission, requireAuth } from "../auth/permissions.js";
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

function checkSectionAction(action) {
  return (req, res, next) => {
    const rules = SECTION_PERMISSIONS[req.params.section];
    if (!rules) {
      res.status(404).json({ error: "Content section not found." });
      return;
    }
    const required = rules[action];
    if (!hasPermission(req.user, required)) {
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
      res.status(201).json({ item: created });
    } catch (err) {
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
      res.json({ item: updated });
    } catch (err) {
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
    res.json({ ok: true, id: req.params.id });
  }),
);

export default router;
