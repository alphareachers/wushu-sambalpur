import mongoose from "mongoose";
import { SiteSettingModel } from "../models/SiteSetting.js";

export const PUBLIC_SPONSOR_PAGE_KEYS = [
  "home",
  "about",
  "wushu",
  "news",
  "events",
  "gallery",
  "achievements",
  "dojos",
  "members",
  "recognitions",
  "testimonials",
  "faqs",
  "contact",
  "privacy",
];

const VALID_PAGE_SET = new Set(PUBLIC_SPONSOR_PAGE_KEYS);
const PUBLIC_CACHE_TTL_MS = 30 * 1000;

export const DEFAULT_SITE_SETTINGS = {
  key: "district_site_settings",
  tickerEnabled: true,
  tickerLabel: "Updates",
  sponsorBarEnabled: true,
  sponsorPages: ["home"],
  contactPhone: "+91 00000 00000",
  contactEmail: "sambalpurwushu@gmail.com",
  officeAddress: "District Wushu Training Hall, Sambalpur, Odisha",
};

let memorySettings = structuredClone(DEFAULT_SITE_SETTINGS);
let publicSettingsCache = null;

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

function assertMemoryFallbackAllowed() {
  if (isDbConnected()) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

export function sanitizeSponsorPages(rawPages, fallback = DEFAULT_SITE_SETTINGS.sponsorPages) {
  if (!Array.isArray(rawPages)) return [...fallback];
  const seen = new Set();
  const clean = [];
  for (const item of rawPages) {
    if (typeof item !== "string") continue;
    const key = item.trim();
    if (VALID_PAGE_SET.has(key) && !seen.has(key)) {
      seen.add(key);
      clean.push(key);
    }
  }
  return clean;
}

function normalizeSettings(doc) {
  const source = doc || DEFAULT_SITE_SETTINGS;
  return {
    key: source.key || DEFAULT_SITE_SETTINGS.key,
    tickerEnabled:
      typeof source.tickerEnabled === "boolean"
        ? source.tickerEnabled
        : DEFAULT_SITE_SETTINGS.tickerEnabled,
    tickerLabel:
      typeof source.tickerLabel === "string" && source.tickerLabel.trim()
        ? source.tickerLabel.trim()
        : DEFAULT_SITE_SETTINGS.tickerLabel,
    sponsorBarEnabled:
      typeof source.sponsorBarEnabled === "boolean"
        ? source.sponsorBarEnabled
        : DEFAULT_SITE_SETTINGS.sponsorBarEnabled,
    sponsorPages: Array.isArray(source.sponsorPages)
      ? sanitizeSponsorPages(source.sponsorPages, DEFAULT_SITE_SETTINGS.sponsorPages)
      : [...DEFAULT_SITE_SETTINGS.sponsorPages],
    contactPhone:
      typeof source.contactPhone === "string"
        ? source.contactPhone
        : DEFAULT_SITE_SETTINGS.contactPhone,
    contactEmail:
      typeof source.contactEmail === "string"
        ? source.contactEmail
        : DEFAULT_SITE_SETTINGS.contactEmail,
    officeAddress:
      typeof source.officeAddress === "string"
        ? source.officeAddress
        : DEFAULT_SITE_SETTINGS.officeAddress,
  };
}

export function invalidateSiteSettingsCache() {
  publicSettingsCache = null;
}

export function resetSiteSettingsMemoryForTests() {
  memorySettings = structuredClone(DEFAULT_SITE_SETTINGS);
  publicSettingsCache = null;
}

export async function getSiteSettingsRecord() {
  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    return normalizeSettings(memorySettings);
  }
  const existing = await SiteSettingModel.findOne({ key: DEFAULT_SITE_SETTINGS.key }).lean();
  if (!existing) {
    const created = await SiteSettingModel.create(DEFAULT_SITE_SETTINGS);
    return normalizeSettings(created.toObject());
  }
  return normalizeSettings(existing);
}

export async function getPublicSiteSettings() {
  if (publicSettingsCache && publicSettingsCache.expiresAt > Date.now()) {
    return structuredClone(publicSettingsCache.settings);
  }
  const full = await getSiteSettingsRecord();
  const publicView = {
    tickerEnabled: full.tickerEnabled,
    tickerLabel: full.tickerLabel,
    sponsorBarEnabled: full.sponsorBarEnabled,
    sponsorPages: full.sponsorPages,
    contactPhone: full.contactPhone,
    contactEmail: full.contactEmail,
    officeAddress: full.officeAddress,
  };
  publicSettingsCache = {
    settings: structuredClone(publicView),
    expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
  };
  return publicView;
}

const SETTINGS_EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const SETTINGS_PHONE_RE = /^[+\d\s()-]{7,30}$/;

function validateContactEmailInput(rawEmail, currentEmail) {
  if (rawEmail === undefined) return currentEmail;
  if (typeof rawEmail !== "string") {
    const err = new Error("Contact email must be a valid email address.");
    err.status = 400;
    throw err;
  }
  const cleaned = rawEmail.trim().slice(0, 120);
  if (cleaned && !SETTINGS_EMAIL_RE.test(cleaned)) {
    const err = new Error("Please enter a valid contact email address.");
    err.status = 400;
    throw err;
  }
  return cleaned;
}

function validateContactPhoneInput(rawPhone, currentPhone) {
  if (rawPhone === undefined) return currentPhone;
  if (typeof rawPhone !== "string") {
    const err = new Error("Contact phone must be a valid phone number.");
    err.status = 400;
    throw err;
  }
  const cleaned = rawPhone.trim().slice(0, 30);
  const digits = cleaned.replace(/\D/g, "");
  if (cleaned && (!SETTINGS_PHONE_RE.test(cleaned) || digits.length < 7 || digits.length > 15)) {
    const err = new Error("Please enter a valid contact phone number (7–15 digits).");
    err.status = 400;
    throw err;
  }
  return cleaned;
}

export async function updateSiteSettingsRecord(rawBody = {}) {
  const current = await getSiteSettingsRecord();
  const update = {
    tickerEnabled:
      typeof rawBody.tickerEnabled === "boolean" ? rawBody.tickerEnabled : current.tickerEnabled,
    tickerLabel:
      typeof rawBody.tickerLabel === "string" && rawBody.tickerLabel.trim()
        ? rawBody.tickerLabel.trim().slice(0, 40)
        : current.tickerLabel,
    sponsorBarEnabled:
      typeof rawBody.sponsorBarEnabled === "boolean"
        ? rawBody.sponsorBarEnabled
        : current.sponsorBarEnabled,
    sponsorPages: Array.isArray(rawBody.sponsorPages)
      ? sanitizeSponsorPages(rawBody.sponsorPages, current.sponsorPages)
      : current.sponsorPages,
    contactPhone: validateContactPhoneInput(rawBody.contactPhone, current.contactPhone),
    contactEmail: validateContactEmailInput(rawBody.contactEmail, current.contactEmail),
    officeAddress:
      typeof rawBody.officeAddress === "string"
        ? rawBody.officeAddress.trim().slice(0, 240)
        : current.officeAddress,
  };

  let saved;
  if (isDbConnected()) {
    const doc = await SiteSettingModel.findOneAndUpdate(
      { key: DEFAULT_SITE_SETTINGS.key },
      { key: DEFAULT_SITE_SETTINGS.key, ...update },
      { new: true, upsert: true },
    ).lean();
    saved = normalizeSettings(doc);
  } else {
    assertMemoryFallbackAllowed();
    memorySettings = normalizeSettings({ key: DEFAULT_SITE_SETTINGS.key, ...update });
    saved = structuredClone(memorySettings);
  }

  invalidateSiteSettingsCache();
  return saved;
}
