import mongoose from "mongoose";

const permissionMetaSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true, maxlength: 80 },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: "", trim: true, maxlength: 300 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    isProtected: { type: Boolean, default: true },
  },
  { timestamps: true },
);

permissionMetaSchema.index({ key: 1 }, { unique: true });

export const PermissionMetaModel =
  mongoose.models.PermissionMeta || mongoose.model("PermissionMeta", permissionMetaSchema);
