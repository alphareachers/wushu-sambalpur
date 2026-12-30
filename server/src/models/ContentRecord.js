import mongoose from "mongoose";
import { SECTION_SCHEMA_MAP } from "../schemas/index.js";

export const SECTION_COLLECTION_CONFIG = {
  news: { modelName: "News", collectionName: "news" },
  events: { modelName: "Event", collectionName: "events" },
  gallery: { modelName: "GalleryItem", collectionName: "gallery" },
  dojos: { modelName: "Dojo", collectionName: "dojos" },
  members: { modelName: "Member", collectionName: "members" },
  recognitions: { modelName: "Recognition", collectionName: "recognitions" },
  testimonials: { modelName: "Testimonial", collectionName: "testimonials" },
  faqs: { modelName: "Faq", collectionName: "faqs" },
};

function getOrCreateSectionModel(sectionKey, modelName, collectionName) {
  if (mongoose.models[modelName]) return mongoose.models[modelName];
  const schema = SECTION_SCHEMA_MAP[sectionKey].mongooseSchema;
  schema.index({ id: 1 }, { unique: true });
  schema.index({ hidden: 1, sortOrder: 1 });
  return mongoose.model(modelName, schema, collectionName);
}

export const NewsModel = getOrCreateSectionModel("news", "News", "news");
export const EventModel = getOrCreateSectionModel("events", "Event", "events");
export const GalleryModel = getOrCreateSectionModel("gallery", "GalleryItem", "gallery");
export const DojoModel = getOrCreateSectionModel("dojos", "Dojo", "dojos");
export const MemberModel = getOrCreateSectionModel("members", "Member", "members");
export const RecognitionModel = getOrCreateSectionModel(
  "recognitions",
  "Recognition",
  "recognitions",
);
export const TestimonialModel = getOrCreateSectionModel(
  "testimonials",
  "Testimonial",
  "testimonials",
);
export const FaqModel = getOrCreateSectionModel("faqs", "Faq", "faqs");

export const SECTION_MODELS = {
  news: NewsModel,
  events: EventModel,
  gallery: GalleryModel,
  dojos: DojoModel,
  members: MemberModel,
  recognitions: RecognitionModel,
  testimonials: TestimonialModel,
  faqs: FaqModel,
};

export function getSectionModel(section) {
  return SECTION_MODELS[section] || null;
}

const seedMetaSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, unique: true },
    seededAt: { type: Date, default: Date.now },
  },
  { timestamps: false, strict: true },
);

export const SeedMetaModel = mongoose.models.SeedMeta || mongoose.model("SeedMeta", seedMetaSchema);
