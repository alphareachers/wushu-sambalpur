import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  parseWithZod,
} from "./common.js";

export const faqFields = [
  { key: "question", label: "Question", type: "text", required: true, maxLength: 300 },
  { key: "answer", label: "Answer", type: "textarea", required: true, maxLength: 2000 },
];

export const faqInputSchema = z
  .object({
    question: cleanedString(300),
    answer: cleanedString(2000),
  })
  .superRefine((data, ctx) => {
    if (!data.question || !data.answer) {
      ctx.addIssue({ code: "custom", message: "Question and answer are required." });
    }
  });

const fieldConstraints = buildFieldConstraints(faqFields);

export const faqMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    question: { type: String, ...fieldConstraints.question, trim: true },
    answer: { type: String, ...fieldConstraints.answer, trim: true },
  },
  { timestamps: true, strict: true },
);

export const faqSchemaDef = {
  key: "faqs",
  label: "FAQs",
  singularLabel: "FAQ",
  description: "Add, edit, hide, or delete frequently asked questions for visitors.",
  visitorTarget: "faqs",
  permissions: {
    view: "faqs.view",
    create: "faqs.manage",
    edit: "faqs.manage",
    hide: "faqs.manage",
    delete: "faqs.manage",
  },
  fields: faqFields,
  zodSchema: faqInputSchema,
  mongooseSchema: faqMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(faqInputSchema, raw || {});
    return { id, question: data.question, answer: data.answer };
  },
};
