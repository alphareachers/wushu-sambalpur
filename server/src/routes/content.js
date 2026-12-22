import { Router } from "express";
import { getPublicSiteSettings } from "../content/siteSettingsStore.js";
import { listPublicSection } from "../content/store.js";

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get(
  "/settings",
  wrap(async (_req, res) => {
    const settings = await getPublicSiteSettings();
    res.json({ settings });
  }),
);

router.get(
  "/:section",
  wrap(async (req, res) => {
    const items = await listPublicSection(req.params.section);
    if (!items) {
      res.status(404).json({ error: "Content section not found." });
      return;
    }
    res.json({ items });
  }),
);

export default router;
