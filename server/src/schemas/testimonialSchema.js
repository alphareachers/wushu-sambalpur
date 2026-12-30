import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  parseWithZod,
} from "./common.js";

export const testimonialFields = [
  { key: "author", label: "Author Name", type: "text", required: true, maxLength: 120 },
  { key: "role", label: "Author Role", type: "text", required: true, maxLength: 140 },
  { key: "tag", label: "Category Tag", type: "text", required: true, maxLength: 60 },
  { key: "quote", label: "Quote", type: "textarea", required: true, maxLength: 800 },
];

export const testimonialInputSchema = z
  .object({
    quote: cleanedString(800),
    author: cleanedString(120),
    role: cleanedString(140),
    tag: cleanedString(60),
  })
  .superRefine((data, ctx) => {
    if (!data.quote || !data.author || !data.role || !data.tag) {
      ctx.addIssue({
        code: "custom",
        message: "Quote, author, role, and tag are required.",
      });
    }
  });

const fieldConstraints = buildFieldConstraints(testimonialFields);

export const testimonialMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    quote: { type: String, ...fieldConstraints.quote, trim: true },
    author: { type: String, ...fieldConstraints.author, trim: true },
    role: { type: String, ...fieldConstraints.role, trim: true },
    tag: { type: String, ...fieldConstraints.tag, trim: true },
    submissionStatus: { type: String, enum: ["pending", "approved"] },
  },
  { timestamps: true, strict: true },
);

export const testimonialSchemaDef = {
  key: "testimonials",
  label: "Testimonials",
  singularLabel: "Testimonial",
  description:
    "Review visitor-submitted testimonials, approve & publish them to the site, hide live ones, or delete submissions (admin editing is disabled).",
  visitorTarget: "testimonials",
  allowCreate: false,
  allowEdit: false,
  permissions: {
    view: "testimonials.view",
    create: "testimonials.manage",
    edit: "testimonials.manage",
    hide: "testimonials.manage",
    delete: "testimonials.manage",
  },
  fields: testimonialFields,
  zodSchema: testimonialInputSchema,
  mongooseSchema: testimonialMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(testimonialInputSchema, raw || {});
    return { id, quote: data.quote, author: data.author, role: data.role, tag: data.tag };
  },
};
