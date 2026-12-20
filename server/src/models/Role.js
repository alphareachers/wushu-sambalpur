import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 400 },
    permissions: { type: [String], default: [] },
    isSystemRole: { type: Boolean, default: false },
    isSuperAdmin: { type: Boolean, default: false },
  },
  { timestamps: true },
);

roleSchema.index({ name: 1 }, { unique: true });
roleSchema.index({ slug: 1 }, { unique: true });

export const RoleModel = mongoose.models.Role || mongoose.model("Role", roleSchema);
