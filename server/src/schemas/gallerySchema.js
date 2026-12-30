import mongoose from "mongoose";
import { z } from "zod";
import {
  ACTIVITY_TYPES,
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  cleanText,
  isCloudinaryMediaUrl,
  isSafeMediaOrLink,
  isValidIsoDate,
  MediaSubSchema,
  normalizeMediaAsset,
  parseWithZod,
} from "./common.js";

export const galleryFields = [
  { key: "title", label: "Album Title", type: "text", required: true, maxLength: 180 },
  {
    key: "category",
    label: "Category",
    type: "select",
    required: true,
    maxLength: 60,
    options: ACTIVITY_TYPES,
  },
  { key: "date", label: "Date", type: "date", required: true, maxLength: 20 },
  { key: "summary", label: "Summary", type: "textarea", required: true, maxLength: 400 },
  { key: "image", label: "Thumbnail Image", type: "image" },
  {
    key: "mediaUrl",
    label: "Album Photos & Videos (Upload Either or Both)",
    type: "mediaItem",
    placeholder: "https://... or sections/camp.webp",
  },
];

export const galleryInputSchema = z
  .object({
    title: cleanedString(180),
    category: cleanedString(60).transform((v) => v || "Camps"),
    type: z.any().optional(),
    date: cleanedString(20),
    summary: cleanedString(400),
    eventId: cleanedString(80),
    image: z.any().optional(),
    media: z.array(z.any()).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.title || !data.summary) {
      ctx.addIssue({ code: "custom", message: "Album title and summary are required." });
      return;
    }
    if (!isValidIsoDate(data.date)) {
      ctx.addIssue({ code: "custom", message: "Date must be in YYYY-MM-DD format." });
    }
  });

const GalleryMediaItemSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, trim: true, maxlength: 100 },
    src: { type: String, required: true, trim: true, maxlength: 500 },
    alt: { type: String, trim: true, maxlength: 220, default: "" },
    kind: { type: String, enum: ["photo", "video"], default: "photo" },
    captions: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false },
);

const fieldConstraints = buildFieldConstraints(galleryFields);

export const galleryMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    category: { type: String, ...fieldConstraints.category, trim: true, default: "Camps" },
    type: { type: String, enum: ["photos", "videos"], default: "photos" },
    eventId: { type: String, trim: true, maxlength: 80 },
    date: { type: String, ...fieldConstraints.date, trim: true },
    image: { type: MediaSubSchema, required: true },
    media: [GalleryMediaItemSchema],
    summary: { type: String, ...fieldConstraints.summary, trim: true },
  },
  { timestamps: true, strict: true },
);

export const gallerySchemaDef = {
  key: "gallery",
  label: "Gallery",
  singularLabel: "Gallery Album",
  description: "Publish photo albums or highlight video clips across Camps, Workshops & Meets.",
  visitorTarget: "gallery",
  permissions: {
    view: "gallery.view",
    create: "gallery.upload_images",
    createVideo: "gallery.upload_videos",
    edit: "gallery.edit",
    hide: "gallery.edit",
    delete: "gallery.delete",
  },
  fields: galleryFields,
  zodSchema: galleryInputSchema,
  mongooseSchema: galleryMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(galleryInputSchema, raw || {});
    const requestedType = data.type === "videos" ? "videos" : "photos";
    const rawMedia = Array.isArray(data.media) ? data.media : [];
    const media = rawMedia
      .map((m, idx) => {
        const src = cleanText(m?.src, 500);
        if (!src) return null;
        const itemKind =
          m?.kind === "video" || (m?.kind !== "photo" && requestedType === "videos")
            ? "video"
            : "photo";
        if (!isSafeMediaOrLink(src) || !isCloudinaryMediaUrl(src, itemKind)) {
          throw new Error(
            itemKind === "video"
              ? "Video links must use your Cloudinary /video/upload/ asset URL."
              : "Photo links must use your Cloudinary /image/upload/ asset URL or a valid local asset.",
          );
        }
        return {
          id: cleanText(m?.id, 100) || `${id}-item-${idx + 1}`,
          src,
          alt: cleanText(m?.alt, 220) || data.title,
          kind: itemKind,
        };
      })
      .filter(Boolean);

    const hasVideos = requestedType === "videos" || media.some((m) => m.kind === "video");
    const hasPhotos = media.some((m) => m.kind === "photo");
    const type = hasVideos && !hasPhotos ? "videos" : "photos";
    const image = normalizeMediaAsset(data.image, data.title, {
      allowVideoPoster: hasVideos,
    }) || {
      src: "sections/camp.webp",
      alt: data.title,
      kind: "photo",
    };

    return {
      id,
      title: data.title,
      category: data.category,
      type,
      ...(data.eventId ? { eventId: data.eventId } : {}),
      date: data.date,
      image,
      media: media.length
        ? media
        : [{ id: `${id}-item-1`, ...image, kind: type === "videos" ? "video" : "photo" }],
      summary: data.summary,
    };
  },
};
