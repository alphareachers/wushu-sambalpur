import mongoose from "mongoose";
import { z } from "zod";
import {
  ACTIVITY_TYPES,
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  isValidIsoDate,
  MediaSubSchema,
  normalizeMediaAsset,
  normalizeNoticeDisplay,
  parseWithZod,
} from "./common.js";

export const eventFields = [
  { key: "title", label: "Title", type: "text", required: true, maxLength: 180 },
  {
    key: "category",
    label: "Category",
    type: "select",
    required: true,
    maxLength: 60,
    options: ACTIVITY_TYPES,
  },
  { key: "startDate", label: "Start Date", type: "date", required: true, maxLength: 20 },
  { key: "endDate", label: "End Date (optional)", type: "date", maxLength: 20 },
  { key: "venue", label: "Venue", type: "text", required: true, maxLength: 180 },
  { key: "location", label: "City / Area (optional)", type: "text", maxLength: 180 },
  { key: "registration", label: "Registration Open", type: "checkbox" },
  { key: "summary", label: "Summary", type: "textarea", required: true, maxLength: 400 },
  { key: "body", label: "Details", type: "textarea", maxLength: 4000 },
  { key: "image", label: "Banner Image", type: "image" },
  {
    key: "video",
    label: "Highlight Video (Optional)",
    type: "video",
    placeholder: "https://res.cloudinary.com/.../video/upload/...",
  },
];

export const eventInputSchema = z
  .object({
    title: cleanedString(180),
    category: cleanedString(60).transform((v) => v || "Camps"),
    startDate: cleanedString(20),
    endDate: cleanedString(20),
    venue: cleanedString(180),
    location: cleanedString(180),
    registration: z
      .any()
      .optional()
      .transform((v) => Boolean(v)),
    summary: cleanedString(400),
    body: cleanedString(4000),
    image: z.any().optional(),
    video: z.any().optional(),
    noticeDisplay: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.title || !data.venue || !data.summary) {
      ctx.addIssue({ code: "custom", message: "Title, venue, and summary are required." });
      return;
    }
    if (!isValidIsoDate(data.startDate)) {
      ctx.addIssue({ code: "custom", message: "Start date must be in YYYY-MM-DD format." });
      return;
    }
    if (data.endDate && (!isValidIsoDate(data.endDate) || data.endDate < data.startDate)) {
      ctx.addIssue({
        code: "custom",
        message: "End date must be valid and on or after start date.",
      });
    }
  });

const SubEventSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 100 },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    startDate: { type: String, trim: true, maxlength: 20 },
    endDate: { type: String, trim: true, maxlength: 20 },
    venue: { type: String, trim: true, maxlength: 180 },
    summary: { type: String, trim: true, maxlength: 400 },
    body: { type: String, trim: true, maxlength: 4000 },
    image: MediaSubSchema,
  },
  { _id: false },
);

const fieldConstraints = buildFieldConstraints(eventFields);

export const eventMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    category: { type: String, ...fieldConstraints.category, trim: true, default: "Camps" },
    status: { type: String, enum: ["upcoming", "past"] },
    registration: { type: Boolean, default: false },
    startDate: { type: String, ...fieldConstraints.startDate, trim: true },
    endDate: { type: String, trim: true, maxlength: fieldConstraints.endDate.maxlength },
    venue: { type: String, ...fieldConstraints.venue, trim: true },
    location: { type: String, trim: true, maxlength: fieldConstraints.location.maxlength },
    summary: { type: String, ...fieldConstraints.summary, trim: true },
    body: { type: String, trim: true, maxlength: fieldConstraints.body.maxlength },
    noticeDisplay: { type: String, enum: ["auto", "show", "hide"] },
    image: MediaSubSchema,
    video: MediaSubSchema,
    subEvents: [SubEventSchema],
  },
  { timestamps: true, strict: true },
);

export const eventSchemaDef = {
  key: "events",
  label: "Camps & Events",
  singularLabel: "Camp / Event",
  description: "Manage district conditioning camps, referee workshops, and tournaments.",
  visitorTarget: "events",
  permissions: {
    view: "events.view",
    create: "events.create",
    edit: "events.edit",
    publish: "events.publish",
    unpublish: "events.unpublish",
    hide: "events.unpublish",
    delete: "events.delete",
  },
  fields: eventFields,
  zodSchema: eventInputSchema,
  mongooseSchema: eventMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(eventInputSchema, raw || {});
    const video = normalizeMediaAsset(data.video, data.title, { kindOverride: "video" });
    const image = normalizeMediaAsset(data.image, data.title, {
      allowVideoPoster: Boolean(video),
    });
    const noticeDisplay = normalizeNoticeDisplay(data.noticeDisplay);
    return {
      id,
      title: data.title,
      category: data.category,
      registration: data.registration,
      startDate: data.startDate,
      ...(data.endDate ? { endDate: data.endDate } : {}),
      venue: data.venue,
      ...(data.location ? { location: data.location } : {}),
      summary: data.summary,
      body: data.body || data.summary,
      ...(noticeDisplay !== "auto" ? { noticeDisplay } : {}),
      ...(image ? { image } : {}),
      ...(video ? { video } : {}),
    };
  },
};
