import mongoose from "mongoose";

const contentRecordSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, index: true },
    recordId: { type: String, required: true },
    hidden: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

contentRecordSchema.index({ section: 1, recordId: 1 }, { unique: true });

const seedMetaSchema = new mongoose.Schema(
  {
    section: { type: String, required: true, unique: true },
    seededAt: { type: Date, default: Date.now },
  },
  { timestamps: false },
);

export const ContentRecordModel =
  mongoose.models.ContentRecord || mongoose.model("ContentRecord", contentRecordSchema);

export const SeedMetaModel = mongoose.models.SeedMeta || mongoose.model("SeedMeta", seedMetaSchema);
