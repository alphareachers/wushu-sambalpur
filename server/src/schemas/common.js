import mongoose from "mongoose";
import { z } from "zod";
import { getCloudinaryEnv } from "../config/env.js";

export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_SCHEMES = new Set(["http:", "https:"]);
export const NOTICE_DISPLAY_MODES = new Set(["auto", "show", "hide"]);
export const ACTIVITY_TYPES = ["Camps", "Workshops", "Tournaments", "Other Activities"];
export const DOJO_LOCALITIES = ["Hans Nagar", "Burla", "Hirakud", "Khetrajpur"];
export const MEDAL_VALUES = ["Gold", "Silver", "Bronze"];
export const MEDAL_TIERS = ["International", "National", "State"];

export const ADMIN_IMAGE_PRESETS = [
  { label: "Arena / Championship (arena.webp)", value: "sections/arena.webp" },
  { label: "Conditioning Camp (camp.webp)", value: "sections/camp.webp" },
  { label: "Training Dojo (dojo.webp)", value: "sections/dojo.webp" },
  { label: "Judges Panel (judges.webp)", value: "sections/judges.webp" },
  { label: "Taolu Aerial Form (taolu.webp)", value: "sections/taolu.webp" },
  { label: "Traditional Weapon (traditional.webp)", value: "sections/traditional.webp" },
  { label: "Group Training (training.webp)", value: "sections/training.webp" },
  { label: "Sanda Sparring (sanda.webp)", value: "hero/sanda.webp" },
];

export function cleanText(value, maxLen = 4000) {
  if (typeof value !== "string") return "";
  return [...value]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 10 || (code >= 32 && code !== 127);
    })
    .join("")
    .trim()
    .slice(0, maxLen);
}

export function normalizeNoticeDisplay(raw) {
  return typeof raw === "string" && NOTICE_DISPLAY_MODES.has(raw) ? raw : "auto";
}

export function isValidIsoDate(value) {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value.trim())) return false;
  const parsed = Date.parse(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed);
}

export function isSafeMediaOrLink(raw) {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;
  if (
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    /^[a-z0-9/_-]+\.[a-z0-9]+$/i.test(trimmed)
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return SAFE_SCHEMES.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function isCloudinaryMediaUrl(raw, kind = "photo", { allowVideoPoster = false } = {}) {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;

  if (/^https?:\/\//i.test(trimmed)) {
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      return false;
    }
    if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
      return false;
    }
    const configuredCloud = getCloudinaryEnv().cloudName;
    const expectedSegment = kind === "video" ? "/video/upload/" : "/image/upload/";
    const matchesCloud = configuredCloud
      ? parsed.pathname.startsWith(`/${encodeURIComponent(configuredCloud)}/`)
      : /^\/[^/]+\//.test(parsed.pathname);
    if (!matchesCloud) return false;
    if (parsed.pathname.includes(expectedSegment)) return true;
    if (allowVideoPoster && kind === "photo" && parsed.pathname.includes("/video/upload/")) {
      return /\.(jpe?g|png|webp)$/i.test(parsed.pathname);
    }
    return false;
  }

  if (kind === "video") return false;
  return (
    ((trimmed.startsWith("/images/") && !trimmed.startsWith("//")) ||
      /^[a-z0-9/_-]+\.(webp|jpe?g|png|avif)$/i.test(trimmed)) &&
    !/\.\./.test(trimmed)
  );
}

export function makeRecordId(base) {
  const slug = cleanText(base, 60)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "item"}-${Date.now().toString(36)}`;
}

export const cleanedString = (maxLen = 4000) =>
  z
    .any()
    .optional()
    .transform((val) => cleanText(typeof val === "string" ? val : "", maxLen));

export function normalizeMediaAsset(raw, fallbackAlt, options = {}) {
  const { kindOverride, allowVideoPoster = false } = options;
  const asset =
    typeof raw === "string"
      ? { src: raw, kind: kindOverride || "photo" }
      : raw && typeof raw === "object"
        ? raw
        : null;
  if (!asset) return undefined;
  const src = cleanText(asset.src, 500);
  if (!src) return undefined;
  const kind = kindOverride || (asset.kind === "video" ? "video" : "photo");
  if (!isSafeMediaOrLink(src) || !isCloudinaryMediaUrl(src, kind, { allowVideoPoster })) {
    throw new Error(
      kind === "video"
        ? "Video URL must point to this association's Cloudinary /video/upload/ storage."
        : "Media URL must point to this association's Cloudinary storage or an approved local image asset.",
    );
  }
  return {
    src,
    alt: cleanText(asset.alt, 220) || fallbackAlt,
    kind,
  };
}

export const MediaSubSchema = new mongoose.Schema(
  {
    src: { type: String, required: true, trim: true, maxlength: 500 },
    alt: { type: String, trim: true, maxlength: 220, default: "" },
    kind: { type: String, enum: ["photo", "video"], default: "photo" },
    captions: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false },
);

export const BASE_PERSISTED_FIELDS = {
  id: { type: String, required: true, trim: true },
  hidden: { type: Boolean, default: false, index: true },
  isDraft: { type: Boolean },
  sortOrder: { type: Number, default: 0 },
};

export function buildFieldConstraints(fields) {
  const map = {};
  for (const field of fields) {
    if (field.type === "image" || field.type === "video" || field.type === "mediaItem") continue;
    map[field.key] = {
      ...(field.required ? { required: true } : {}),
      ...(field.maxLength ? { maxlength: field.maxLength } : {}),
    };
  }
  return map;
}

export function parseWithZod(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new Error(firstIssue?.message || "Invalid input.");
  }
  return result.data;
}
