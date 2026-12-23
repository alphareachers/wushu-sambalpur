import mongoose from "mongoose";
import { AuditLogModel } from "../models/AuditLog.js";

const SENSITIVE_KEY_RE = /password|hash|token|secret|cookie|smtp|pass/i;
const memoryLogs = [];
let memorySeq = 1;

function useMongo() {
  return mongoose.connection.readyState === 1;
}

function assertAuditDbOrTest() {
  if (useMongo()) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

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
    if (useMongo()) {
      const created = await AuditLogModel.create(entry);
      return {
        id: String(created._id),
        ...entry,
        createdAt: created.createdAt.toISOString(),
      };
    }
  } catch {
    // Non-blocking audit persistence in degraded mode
  }

  if (process.env.NODE_ENV !== "test") {
    return null;
  }

  const memEntry = {
    id: `audit-${memorySeq++}`,
    ...entry,
    createdAt: entry.createdAt.toISOString(),
  };
  memoryLogs.unshift(memEntry);
  if (memoryLogs.length > 1000) memoryLogs.length = 1000;
  return memEntry;
}

export async function listAuditLogs({
  action = "",
  targetType = "",
  search = "",
  limit = 100,
} = {}) {
  assertAuditDbOrTest();
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
  if (useMongo()) {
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

  const term = search.trim().toLowerCase();
  return memoryLogs
    .filter((entry) => {
      if (action && entry.action !== action) return false;
      if (targetType && entry.targetType !== targetType) return false;
      if (!term) return true;
      return (
        entry.actorEmail.toLowerCase().includes(term) ||
        entry.actorName.toLowerCase().includes(term) ||
        entry.action.toLowerCase().includes(term) ||
        entry.targetLabel.toLowerCase().includes(term)
      );
    })
    .slice(0, safeLimit);
}

export function resetAuditMemoryForTests() {
  memoryLogs.length = 0;
  memorySeq = 1;
}
