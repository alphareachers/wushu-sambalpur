import mongoose from "mongoose";

const activeSessionSchema = new mongoose.Schema(
  {
    sid: { type: String, required: true, unique: true, index: true },
    adminId: { type: String, required: true },
    lastActivityAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: false },
);

activeSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ActiveSessionModel =
  mongoose.models.ActiveSession || mongoose.model("ActiveSession", activeSessionSchema);
