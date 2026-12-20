import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  actorId: { type: String, default: "system", index: true },
  actorEmail: { type: String, default: "" },
  actorName: { type: String, default: "System" },
  action: { type: String, required: true, trim: true, maxlength: 100, index: true },
  targetType: { type: String, required: true, trim: true, maxlength: 60, index: true },
  targetId: { type: String, default: "" },
  targetLabel: { type: String, default: "", maxlength: 200 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const AuditLogModel = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
