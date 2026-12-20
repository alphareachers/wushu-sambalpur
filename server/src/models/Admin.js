import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 140 },
    passwordHash: { type: String, default: null },
    roleId: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    status: {
      type: String,
      enum: ["active", "pending_invite", "inactive"],
      default: "active",
      index: true,
    },
    tokenVersion: { type: Number, default: 0 },
    mustChangePassword: { type: Boolean, default: false },
    passwordChangedAt: { type: Date, default: null },
    resetPasswordTokenHash: { type: String, default: null, select: false },
    resetCodeHash: { type: String, default: null, select: false },
    resetCodeAttempts: { type: Number, default: 0 },
    resetPasswordExpires: { type: Date, default: null },
    inviteTokenHash: { type: String, default: null, select: false },
    inviteTokenExpires: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true },
);

adminSchema.index({ email: 1 }, { unique: true });

export const AdminModel = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
