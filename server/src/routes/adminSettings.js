import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { requireAuth, requirePermission } from "../auth/permissions.js";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettingsRecord,
  updateSiteSettingsRecord,
} from "../content/siteSettingsStore.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("settings.view"),
  wrap(async (_req, res) => {
    const settings = await getSiteSettingsRecord();
    res.json({ settings });
  }),
);

router.put(
  "/",
  requireAuth,
  requirePermission("settings.edit"),
  wrap(async (req, res) => {
    const saved = await updateSiteSettingsRecord(req.body ?? {});

    await recordAuditEvent({
      actor: req.user,
      action: "settings.updated",
      targetType: "settings",
      targetId: DEFAULT_SITE_SETTINGS.key,
      targetLabel: "District Website Settings",
      metadata: {
        sponsorBarEnabled: saved.sponsorBarEnabled,
        sponsorPages: saved.sponsorPages,
      },
    });

    res.json({ settings: saved });
  }),
);

export default router;
