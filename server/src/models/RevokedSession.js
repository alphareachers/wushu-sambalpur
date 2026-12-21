import mongoose from "mongoose";

const revokedSessionSchema = new mongoose.Schema(
  {
    sid: { type: String, required: true, unique: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false },
);

revokedSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RevokedSessionModel =
  mongoose.models.RevokedSession || mongoose.model("RevokedSession", revokedSessionSchema);
