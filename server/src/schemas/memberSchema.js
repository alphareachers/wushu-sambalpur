import mongoose from "mongoose";
import { z } from "zod";
import {
  BASE_PERSISTED_FIELDS,
  buildFieldConstraints,
  cleanedString,
  MediaSubSchema,
  normalizeMediaAsset,
  parseWithZod,
} from "./common.js";

export const memberFields = [
  { key: "title", label: "Full Name", type: "text", required: true, maxLength: 140 },
  { key: "designation", label: "Designation", type: "text", required: true, maxLength: 100 },
  { key: "reportsTo", label: "Tree Parent (Optional)", type: "reportsTo", maxLength: 80 },
  { key: "bio", label: "Individual Role", type: "textarea", required: true, maxLength: 500 },
  { key: "image", label: "Member Photo (Optional)", type: "image" },
];

export const memberInputSchema = z
  .object({
    title: cleanedString(140),
    designation: cleanedString(100),
    reportsTo: cleanedString(80),
    bio: cleanedString(500),
    image: z.any().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.title || !data.designation || !data.bio) {
      ctx.addIssue({
        code: "custom",
        message: "Name, designation, and individual role bio are required.",
      });
    }
  });

const fieldConstraints = buildFieldConstraints(memberFields);

export const memberMongooseSchema = new mongoose.Schema(
  {
    ...BASE_PERSISTED_FIELDS,
    title: { type: String, ...fieldConstraints.title, trim: true },
    designation: { type: String, ...fieldConstraints.designation, trim: true },
    reportsTo: { type: String, trim: true, maxlength: fieldConstraints.reportsTo.maxlength },
    bio: { type: String, ...fieldConstraints.bio, trim: true },
    image: MediaSubSchema,
  },
  { timestamps: true, strict: true },
);

export const memberSchemaDef = {
  key: "members",
  label: "Members",
  singularLabel: "Association Member",
  description: "Manage executive officials, designations, individual roles, and hierarchy tree.",
  visitorTarget: "members",
  permissions: {
    view: "members.view",
    create: "members.create",
    edit: "members.edit",
    hide: "members.edit",
    delete: "members.delete",
  },
  fields: memberFields,
  zodSchema: memberInputSchema,
  mongooseSchema: memberMongooseSchema,
  normalize(raw, id) {
    const data = parseWithZod(memberInputSchema, raw || {});
    if (data.reportsTo && data.reportsTo === id) {
      throw new Error("A member cannot report to themselves.");
    }
    const image = normalizeMediaAsset(data.image, `${data.title} (${data.designation})`);
    if (image && image.kind !== "photo") {
      throw new Error("Member photo must be an image asset.");
    }
    return {
      id,
      title: data.title,
      designation: data.designation,
      ...(data.reportsTo ? { reportsTo: data.reportsTo } : {}),
      bio: data.bio,
      ...(image ? { image } : {}),
    };
  },
};
