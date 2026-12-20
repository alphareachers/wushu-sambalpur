import mongoose from "mongoose";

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

function createSectionSchema() {
  const schema = new mongoose.Schema(
    {
      id: { type: String, required: true, trim: true },
      hidden: { type: Boolean, default: false, index: true },
      sortOrder: { type: Number, default: 0 },
    },
    { timestamps: true, strict: false },
  );
  schema.index({ id: 1 }, { unique: true });
  schema.index({ hidden: 1, sortOrder: 1 });
  return schema;
}

function getOrCreateSectionModel(modelName, collectionName) {
  return (
    mongoose.models[modelName] || mongoose.model(modelName, createSectionSchema(), collectionName)
  );
}

export const NewsModel = getOrCreateSectionModel("News", "news");
export const EventModel = getOrCreateSectionModel("Event", "events");
export const GalleryModel = getOrCreateSectionModel("GalleryItem", "gallery");
export const DojoModel = getOrCreateSectionModel("Dojo", "dojos");
export const MemberModel = getOrCreateSectionModel("Member", "members");
export const RecognitionModel = getOrCreateSectionModel("Recognition", "recognitions");
export const TestimonialModel = getOrCreateSectionModel("Testimonial", "testimonials");
export const FaqModel = getOrCreateSectionModel("Faq", "faqs");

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
  { timestamps: false },
);

export const SeedMetaModel = mongoose.models.SeedMeta || mongoose.model("SeedMeta", seedMetaSchema);
