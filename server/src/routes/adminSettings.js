import { Router } from "express";
import mongoose from "mongoose";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { requireAuth, requirePermission } from "../auth/permissions.js";
import { SiteSettingModel } from "../models/SiteSetting.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const DEFAULT_SETTINGS = {
  key: "district_site_settings",
  tickerEnabled: true,
  tickerLabel: "Updates",
  sponsorBarEnabled: true,
  contactPhone: "+91 98765 43210",
  contactEmail: "sambalpurwushu@gmail.com",
  officeAddress: "District Wushu Training Hall, Sambalpur, Odisha",
};

let memorySettings = { ...DEFAULT_SETTINGS };

function useMongo() {
  return mongoose.connection.readyState === 1;
}

const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("settings.view"),
  wrap(async (_req, res) => {
    if (useMongo()) {
      const existing = await SiteSettingModel.findOne({ key: DEFAULT_SETTINGS.key }).lean();
      if (!existing) {
        const created = await SiteSettingModel.create(DEFAULT_SETTINGS);
        res.json({ settings: created.toObject() });
        return;
      }
      res.json({ settings: existing });
      return;
    }
    res.json({ settings: memorySettings });
  }),
);

router.put(
  "/",
  requireAuth,
  requirePermission("settings.edit"),
  wrap(async (req, res) => {
    const body = req.body ?? {};
    const update = {
      tickerEnabled:
        typeof body.tickerEnabled === "boolean" ? body.tickerEnabled : memorySettings.tickerEnabled,
      tickerLabel:
        typeof body.tickerLabel === "string" && body.tickerLabel.trim()
          ? body.tickerLabel.trim().slice(0, 40)
          : memorySettings.tickerLabel,
      sponsorBarEnabled:
        typeof body.sponsorBarEnabled === "boolean"
          ? body.sponsorBarEnabled
          : memorySettings.sponsorBarEnabled,
      contactPhone:
        typeof body.contactPhone === "string"
          ? body.contactPhone.trim().slice(0, 30)
          : memorySettings.contactPhone,
      contactEmail:
        typeof body.contactEmail === "string"
          ? body.contactEmail.trim().slice(0, 120)
          : memorySettings.contactEmail,
      officeAddress:
        typeof body.officeAddress === "string"
          ? body.officeAddress.trim().slice(0, 240)
          : memorySettings.officeAddress,
    };

    let saved = { ...DEFAULT_SETTINGS, ...update };
    if (useMongo()) {
      saved = await SiteSettingModel.findOneAndUpdate(
        { key: DEFAULT_SETTINGS.key },
        { key: DEFAULT_SETTINGS.key, ...update },
        { new: true, upsert: true },
      ).lean();
    } else {
      memorySettings = saved;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "settings.updated",
      targetType: "settings",
      targetId: DEFAULT_SETTINGS.key,
      targetLabel: "District Website Settings",
    });

    res.json({ settings: saved });
  }),
);

export default router;
