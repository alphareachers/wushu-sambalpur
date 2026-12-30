import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  isValidIsoDate,
  MEDAL_TIERS,
  MEDAL_VALUES,
  normalizeMediaAsset,
  normalizeNoticeDisplay,
  parseWithZod,
  MediaSubSchema,
} from "./common.js";

export const newsFields = [
  { key: "title", label: "Headline", type: "text", required: true, maxLength: 180 },
  { key: "date", label: "Publication Date", type: "date", required: true, maxLength: 20 },
  { key: "summary", label: "Summary", type: "textarea", required: true, maxLength: 400 },
  { key: "body", label: "Full Article", type: "textarea", maxLength: 4000 },
  { key: "image", label: "Cover Image", type: "image" },
  {
    key: "video",
    label: "Video Clip (Optional)",
    type: "video",
    placeholder: "https://res.cloudinary.com/.../video/upload/...",
  },
];

const medalInputSchema = z.object({
  athlete: cleanedString(120),
  medal: z
    .any()
    .optional()
    .transform((v) => (MEDAL_VALUES.includes(v) ? v : "Bronze")),
  tier: z
    .any()
    .optional()
    .transform((v) => (MEDAL_TIERS.includes(v) ? v : "State")),
  event: cleanedString(200),
  trainingCentre: cleanedString(140),
  coach: cleanedString(120),
  year: cleanedString(10),
});

export const newsInputSchema = z
  .object({
    title: cleanedString(180),
    date: cleanedString(20),
    summary: cleanedString(400),
    body: cleanedString(4000),
    image: z.any().optional(),
    video: z.any().optional(),
    noticeDisplay: z.any().optional(),
    eventId: cleanedString(80),
    albumId: cleanedString(80),
    medals: z.array(medalInputSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.title || !data.summary) {
      ctx.addIssue({ code: "custom", message: "Title and summary are required." });
    }
    if (!isValidIsoDate(data.date)) {
      ctx.addIssue({ code: "custom", message: "Date must be in YYYY-MM-DD format." });
    }
  });

const MedalSubSchema = new mongoose.Schema(
  {
    athlete: { type: String, required: true, trim: true, maxlength: 120 },
    medal: { type: String, enum: MEDAL_VALUES, default: "Bronze" },
    tier: { type: String, enum: MEDAL_TIERS, default: "State" },
    event: { type: String, trim: true, maxlength: 200 },
    trainingCentre: { type: String, trim: true, maxlength: 140 },
    coach: { type: String, trim: true, maxlength: 120 },
    year: { type: String, trim: true, maxlength: 10 },
  },
  { _id: false },
);

const fieldConstraints = buildFieldConstraints(newsFields);

export const newsMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    date: { type: String, ...fieldConstraints.date, trim: true },
    summary: { type: String, ...fieldConstraints.summary, trim: true },
    body: { type: String, trim: true, maxlength: fieldConstraints.body.maxlength },
    noticeDisplay: { type: String, enum: ["auto", "show", "hide"] },
    image: MediaSubSchema,
    video: MediaSubSchema,
    eventId: { type: String, trim: true, maxlength: 80 },
    albumId: { type: String, trim: true, maxlength: 80 },
    medals: [MedalSubSchema],
  },
  { timestamps: true, strict: true },
);

export const newsSchemaDef = {
  key: "news",
  label: "News",
  singularLabel: "News Dispatch",
  description:
    "Add, edit, hide, or delete news dispatches and optional medal results (automatically updates Achievements).",
  visitorTarget: "news",
  permissions: {
    view: "news.view",
    create: "news.create",
    edit: "news.edit",
    publish: "news.publish",
    unpublish: "news.unpublish",
    hide: "news.unpublish",
    delete: "news.delete",
  },
  supportsMedals: true,
  fields: newsFields,
  zodSchema: newsInputSchema,
  mongooseSchema: newsMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(newsInputSchema, raw || {});
    const video = normalizeMediaAsset(data.video, data.title, { kindOverride: "video" });
    const image = normalizeMediaAsset(data.image, data.title, {
      allowVideoPoster: Boolean(video),
    });
    const noticeDisplay = normalizeNoticeDisplay(data.noticeDisplay);
    const medals = Array.isArray(data.medals)
      ? data.medals
          .map((m) => ({
            ...m,
            year: m.year || data.date.slice(0, 4),
          }))
          .filter((m) => m.athlete)
      : undefined;
    return {
      id,
      title: data.title,
      date: data.date,
      summary: data.summary,
      body: data.body || data.summary,
      ...(noticeDisplay !== "auto" ? { noticeDisplay } : {}),
      ...(image ? { image } : {}),
      ...(video ? { video } : {}),
      ...(data.eventId ? { eventId: data.eventId } : {}),
      ...(data.albumId ? { albumId: data.albumId } : {}),
      ...(medals?.length ? { medals } : {}),
    };
  },
};
