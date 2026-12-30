import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  DOJO_LOCALITIES,
  MediaSubSchema,
  normalizeMediaAsset,
  parseWithZod,
} from "./common.js";

export const dojoFields = [
  { key: "title", label: "Dojo Name", type: "text", required: true, maxLength: 160 },
  {
    key: "locality",
    label: "Locality",
    type: "select",
    required: true,
    maxLength: 80,
    options: DOJO_LOCALITIES,
  },
  { key: "location", label: "Full Address", type: "text", required: true, maxLength: 240 },
  { key: "instructor", label: "Head Instructor", type: "text", required: true, maxLength: 120 },
  { key: "contact", label: "Contact Phone", type: "text", required: true, maxLength: 40 },
  {
    key: "training",
    label: "Schedule & Disciplines",
    type: "textarea",
    required: true,
    maxLength: 400,
  },
  { key: "image", label: "Dojo Photo", type: "image" },
];

export const dojoInputSchema = z
  .object({
    title: cleanedString(160),
    locality: cleanedString(80),
    location: cleanedString(240),
    instructor: cleanedString(120),
    contact: cleanedString(40),
    training: cleanedString(400),
    image: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      !data.title ||
      !data.locality ||
      !data.location ||
      !data.instructor ||
      !data.contact ||
      !data.training
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Dojo name, locality, address, instructor, contact, and schedule are required.",
      });
    }
  });

const fieldConstraints = buildFieldConstraints(dojoFields);

export const dojoMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    locality: { type: String, ...fieldConstraints.locality, trim: true },
    location: { type: String, ...fieldConstraints.location, trim: true },
    instructor: { type: String, ...fieldConstraints.instructor, trim: true },
    contact: { type: String, ...fieldConstraints.contact, trim: true },
    training: { type: String, ...fieldConstraints.training, trim: true },
    image: { type: MediaSubSchema, required: true },
    summary: { type: String, trim: true, maxlength: 400 },
    body: { type: String, trim: true, maxlength: 4000 },
  },
  { timestamps: true, strict: true },
);

export const dojoSchemaDef = {
  key: "dojos",
  label: "Explore Dojos",
  singularLabel: "Dojo Centre",
  description: "Add or update Sambalpur affiliated training centres, coaches, and timings.",
  visitorTarget: "dojos",
  permissions: {
    view: "dojos.view",
    create: "dojos.create",
    edit: "dojos.edit",
    hide: "dojos.edit",
    delete: "dojos.delete",
  },
  fields: dojoFields,
  zodSchema: dojoInputSchema,
  mongooseSchema: dojoMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(dojoInputSchema, raw || {});
    const image = normalizeMediaAsset(data.image, data.title) || {
      src: "sections/dojo.webp",
      alt: data.title,
      kind: "photo",
    };
    return {
      id,
      title: data.title,
      locality: data.locality,
      location: data.location,
      instructor: data.instructor,
      contact: data.contact,
      training: data.training,
      image,
    };
  },
};
