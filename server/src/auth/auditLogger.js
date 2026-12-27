import { isDbConnected, requireDb } from "../config/db.js";
import { AuditLogModel } from "../models/AuditLog.js";

const SENSITIVE_KEY_RE = /password|hash|token|secret|cookie|smtp|pass/i;

export function sanitizeAuditMetadata(value, depth = 0) {
  if (depth > 3 || value == null) return null;
  if (typeof value === "string") return value.slice(0, 300);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }
  if (typeof value === "object") {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEY_RE.test(key)) continue;
      cleaned[key] = sanitizeAuditMetadata(val, depth + 1);
    }
    return cleaned;
  }
  return null;
}

export async function recordAuditEvent({
  actor = null,
  action,
  targetType,
  targetId = "",
  targetLabel = "",
  metadata = {},
}) {
  if (!isDbConnected()) return null;

  const entry = {
    actorId: actor?.id ? String(actor.id) : "system",
    actorEmail: actor?.email || "",
    actorName: actor?.name || "System",
    action: String(action),
    targetType: String(targetType),
    targetId: String(targetId || ""),
    targetLabel: String(targetLabel || "").slice(0, 200),
    metadata: sanitizeAuditMetadata(metadata) || {},
    createdAt: new Date(),
  };

  try {
    const created = await AuditLogModel.create(entry);
    return {
      id: String(created._id),
      ...entry,
      createdAt: created.createdAt.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function listAuditLogs({
  action = "",
  targetType = "",
  search = "",
  limit = 100,
} = {}) {
  requireDb();
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  const query = {};
  if (action) query.action = action;
  if (targetType) query.targetType = targetType;
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ actorEmail: rx }, { actorName: rx }, { action: rx }, { targetLabel: rx }];
  }
  const docs = await AuditLogModel.find(query).sort({ createdAt: -1 }).limit(safeLimit).lean();
  return docs.map((d) => ({
    id: String(d._id),
    actorId: d.actorId,
    actorEmail: d.actorEmail,
    actorName: d.actorName,
    action: d.action,
    targetType: d.targetType,
    targetId: d.targetId,
    targetLabel: d.targetLabel,
    metadata: d.metadata || {},
    createdAt: new Date(d.createdAt).toISOString(),
  }));
}
