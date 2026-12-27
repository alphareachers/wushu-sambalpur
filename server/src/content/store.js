import mongoose from "mongoose";
import { isDbConnected, requireDb } from "../config/db.js";
import { getSectionModel } from "../models/ContentRecord.js";
import { assertNoMemberCycle } from "./storeMemberGuard.js";
import {
  ensureSeeded,
  extractCleanItem,
  getDocObjectId,
  migrateLegacyContentCollections,
  resetSeedMigrationState,
} from "./storeMigration.js";
import {
  computeEventStatus,
  makeRecordId,
  normalizeNoticeDisplay,
  normalizeSectionPayload,
  SECTION_PERMISSIONS,
} from "./validators.js";

const publicSectionCache = new Map();
const PUBLIC_CACHE_TTL_MS = 60 * 1000;

function extractClean(doc, includeHidden = false) {
  return extractCleanItem(doc, includeHidden, computeEventStatus);
}

function buildRecordFilter(id) {
  if (mongoose.isValidObjectId(id)) {
    return { $or: [{ id }, { _id: new mongoose.Types.ObjectId(id) }] };
  }
  return { id };
}

export function invalidateSectionCache(section) {
  if (section) {
    publicSectionCache.delete(section);
    return;
  }
  publicSectionCache.clear();
}

export function resetStoreCacheForTests() {
  resetSeedMigrationState();
  publicSectionCache.clear();
}

export { migrateLegacyContentCollections };

export async function listPublicSection(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();
  const cached = publicSectionCache.get(section);
  if (cached && cached.expiresAt > Date.now()) {
    const items = structuredClone(cached.items);
    if (section === "events") {
      return items.map((item) => ({ ...item, status: computeEventStatus(item) }));
    }
    return items;
  }
  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const docs = await Model.find({ hidden: { $ne: true } })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  const items = docs.map((doc) => extractClean(doc, false));
  publicSectionCache.set(section, {
    items: structuredClone(items),
    expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS,
  });
  return items;
}

export async function warmPublicContentCache() {
  if (!isDbConnected()) return;
  await migrateLegacyContentCollections();
  await Promise.all(Object.keys(SECTION_PERMISSIONS).map((s) => listPublicSection(s)));
}

export async function getSectionCounts() {
  requireDb();
  const sections = Object.keys(SECTION_PERMISSIONS);
  const counts = {};
  for (const s of sections) counts[s] = { total: 0, published: 0, hidden: 0 };

  await Promise.all(
    sections.map(async (s) => {
      await ensureSeeded(s);
      const Model = getSectionModel(s);
      const [total, hidden] = await Promise.all([
        Model.countDocuments(),
        Model.countDocuments({ hidden: true }),
      ]);
      counts[s] = { total, published: Math.max(0, total - hidden), hidden };
    }),
  );
  return counts;
}

export async function listAdminSection(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();
  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const docs = await Model.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs.map((doc) => extractClean(doc, true));
}

export async function createSectionItem(section, rawInput, options = {}) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();
  const baseLabel = rawInput?.title || rawInput?.question || rawInput?.author || section;
  const id = makeRecordId(baseLabel);
  const payload = normalizeSectionPayload(section, rawInput, id);
  const initialHidden = Boolean(options.initialHidden);
  const isDraft = Boolean(options.isDraft);

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  if (section === "members") {
    const existingMembers = await Model.find({}).select("id reportsTo").lean();
    assertNoMemberCycle(existingMembers, id, payload.reportsTo);
  }
  const minDoc = await Model.findOne().sort({ sortOrder: 1 }).lean();
  const sortOrder = minDoc ? (minDoc.sortOrder ?? 0) - 1 : 0;
  const created = await Model.create({
    ...payload,
    hidden: initialHidden,
    ...(isDraft ? { isDraft: true } : {}),
    sortOrder,
  });
  invalidateSectionCache(section);
  return extractClean(created.toObject(), true);
}

function applyPreservedNoticeDisplay(payload, existing, section, preserveNoticeDisplay) {
  if (!preserveNoticeDisplay || (section !== "news" && section !== "events")) return payload;
  const next = { ...payload };
  if (existing?.noticeDisplay === "show" || existing?.noticeDisplay === "hide") {
    next.noticeDisplay = existing.noticeDisplay;
  } else {
    Reflect.deleteProperty(next, "noticeDisplay");
  }
  return next;
}

export async function updateSectionItem(section, id, rawInput, options = {}) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();
  const basePayload = normalizeSectionPayload(section, rawInput, id);
  const preserveNotice = Boolean(options.preserveNoticeDisplay);

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const filter = buildRecordFilter(id);
  const existing = await Model.findOne(filter).lean();
  if (!existing) return undefined;

  const payload = applyPreservedNoticeDisplay(basePayload, existing, section, preserveNotice);
  const resolvedId = existing.id || payload.id;
  if (section === "members") {
    const existingMembers = await Model.find({}).select("id reportsTo").lean();
    assertNoMemberCycle(existingMembers, resolvedId, payload.reportsTo);
  }
  const replacement = {
    ...payload,
    id: resolvedId,
    hidden: Boolean(existing.hidden),
    ...(existing.isDraft ? { isDraft: true } : {}),
    sortOrder: typeof existing.sortOrder === "number" ? existing.sortOrder : 0,
    createdAt: existing.createdAt || new Date(),
    updatedAt: new Date(),
  };
  await Model.replaceOne({ _id: getDocObjectId(existing) }, replacement);
  invalidateSectionCache(section);
  return extractClean(replacement, true);
}

export async function setSectionItemNoticeDisplay(section, id, rawMode) {
  if (section !== "news" && section !== "events") return null;
  requireDb();
  const noticeDisplay = normalizeNoticeDisplay(rawMode);

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const updateOp =
    noticeDisplay === "auto" ? { $unset: { noticeDisplay: "" } } : { $set: { noticeDisplay } };
  const updated = await Model.findOneAndUpdate(buildRecordFilter(id), updateOp, {
    returnDocument: "after",
  }).lean();
  if (!updated) return undefined;
  invalidateSectionCache(section);
  return extractClean(updated, true);
}

export async function setSectionItemVisibility(section, id, hidden) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const updateQuery = hidden
    ? { $set: { hidden: true } }
    : { $set: { hidden: false }, $unset: { isDraft: "" } };
  const updated = await Model.findOneAndUpdate(buildRecordFilter(id), updateQuery, {
    returnDocument: "after",
  }).lean();
  if (!updated) return undefined;
  invalidateSectionCache(section);
  return extractClean(updated, true);
}

export async function deleteSectionItem(section, id) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  requireDb();

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const result = await Model.deleteOne(buildRecordFilter(id));
  if (result.deletedCount > 0) invalidateSectionCache(section);
  return result.deletedCount > 0;
}
