import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  isSafeMediaOrLink,
  MediaSubSchema,
  normalizeMediaAsset,
  parseWithZod,
} from "./common.js";

export const recognitionFields = [
  { key: "title", label: "Organisation Name", type: "text", required: true, maxLength: 180 },
  { key: "summary", label: "Summary", type: "textarea", required: true, maxLength: 400 },
  { key: "body", label: "Details", type: "textarea", maxLength: 3000 },
  {
    key: "documentUrl",
    label: "Reference Document URL (optional)",
    type: "url",
    maxLength: 500,
    placeholder: "https://...",
  },
];

export const recognitionInputSchema = z
  .object({
    title: cleanedString(180),
    summary: cleanedString(400),
    body: cleanedString(3000),
    documentUrl: cleanedString(500),
    image: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.title || !data.summary) {
      ctx.addIssue({ code: "custom", message: "Organisation title and summary are required." });
      return;
    }
    if (data.documentUrl && !isSafeMediaOrLink(data.documentUrl)) {
      ctx.addIssue({ code: "custom", message: "Document URL must be http/https or local path." });
    }
  });

const fieldConstraints = buildFieldConstraints(recognitionFields);

export const recognitionMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    summary: { type: String, ...fieldConstraints.summary, trim: true },
    body: { type: String, trim: true, maxlength: fieldConstraints.body.maxlength },
    documentUrl: { type: String, trim: true, maxlength: fieldConstraints.documentUrl.maxlength },
    image: MediaSubSchema,
  },
  { timestamps: true, strict: true },
);

export const recognitionSchemaDef = {
  key: "recognitions",
  label: "Recognitions",
  singularLabel: "Recognition",
  description: "Maintain state, national, and Olympic governing body affiliations.",
  visitorTarget: "recognitions",
  permissions: {
    view: "recognitions.view",
    create: "recognitions.create",
    edit: "recognitions.edit",
    hide: "recognitions.edit",
    delete: "recognitions.delete",
  },
  fields: recognitionFields,
  zodSchema: recognitionInputSchema,
  mongooseSchema: recognitionMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(recognitionInputSchema, raw || {});
    const image = normalizeMediaAsset(data.image, data.title);
    return {
      id,
      title: data.title,
      summary: data.summary,
      body: data.body || data.summary,
      ...(data.documentUrl ? { documentUrl: data.documentUrl } : {}),
      ...(image ? { image } : {}),
    };
  },
};
