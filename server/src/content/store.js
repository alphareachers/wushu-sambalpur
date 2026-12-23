import mongoose from "mongoose";
import { getSectionModel, SECTION_MODELS, SeedMetaModel } from "../models/ContentRecord.js";
import { INITIAL_SECTION_SEED } from "./seedData.js";
import {
  computeEventStatus,
  makeRecordId,
  normalizeNoticeDisplay,
  normalizeSectionPayload,
  SECTION_PERMISSIONS,
} from "./validators.js";

const memoryStore = new Map();
const seededSections = new Set();
const publicSectionCache = new Map();
const PUBLIC_CACHE_TTL_MS = 60 * 1000;
let legacyMigrationPromise = null;

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

function assertMemoryFallbackAllowed() {
  if (isDbConnected()) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

function getDocObjectId(doc) {
  return Reflect.get(doc || {}, "_id");
}

function extractCleanItem(doc, includeHidden = false) {
  const base = doc?.payload && typeof doc.payload === "object" ? doc.payload : doc || {};
  const copy = { ...base };
  Reflect.deleteProperty(copy, "_id");
  Reflect.deleteProperty(copy, "__v");
  Reflect.deleteProperty(copy, "sortOrder");
  Reflect.deleteProperty(copy, "createdAt");
  Reflect.deleteProperty(copy, "updatedAt");
  Reflect.deleteProperty(copy, "section");
  Reflect.deleteProperty(copy, "recordId");
  Reflect.deleteProperty(copy, "payload");
  if (!copy.id) {
    const rawId = doc?.recordId || getDocObjectId(doc);
    if (rawId) copy.id = String(rawId);
  }
  if (includeHidden) {
    copy.hidden = Boolean(doc?.hidden);
    if (doc?.isDraft) copy.isDraft = true;
    else Reflect.deleteProperty(copy, "isDraft");
  } else {
    Reflect.deleteProperty(copy, "hidden");
    Reflect.deleteProperty(copy, "isDraft");
  }
  if (copy.startDate && copy.venue !== undefined) {
    copy.status = computeEventStatus(copy);
  }
  return copy;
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

function getMemorySection(section) {
  if (!memoryStore.has(section)) {
    const initial = (INITIAL_SECTION_SEED[section] || []).map((item, idx) => ({
      ...structuredClone(item),
      hidden: false,
      sortOrder: idx,
    }));
    memoryStore.set(section, initial);
  }
  return memoryStore.get(section);
}

export function resetMemoryStoreForTests() {
  memoryStore.clear();
  seededSections.clear();
  publicSectionCache.clear();
  legacyMigrationPromise = null;
}

/**
 * Migrates documents from the legacy combined `contentrecords` collection into
 * individual per-section collections (`news`, `events`, `gallery`, etc.), then drops
 * `contentrecords` once all known records are safely transferred.
 */
export async function migrateLegacyContentCollections() {
  if (!isDbConnected() || !mongoose.connection.db) return;
  if (legacyMigrationPromise) return legacyMigrationPromise;

  legacyMigrationPromise = (async () => {
    const db = mongoose.connection.db;
    const cols = await db.listCollections({ name: "contentrecords" }).toArray();
    if (cols.length === 0) return;

    const legacyCollection = db.collection("contentrecords");
    const legacyDocs = await legacyCollection.find({}).toArray();
    const touchedSections = new Set();

    for (const legacyDoc of legacyDocs) {
      const section = legacyDoc.section;
      const Model = getSectionModel(section);
      if (!Model) continue;

      const cleanPayload = extractCleanItem(legacyDoc, false);
      const recordId = cleanPayload.id || legacyDoc.recordId || String(getDocObjectId(legacyDoc));
      const sortOrder = typeof legacyDoc.sortOrder === "number" ? legacyDoc.sortOrder : 0;

      await Model.collection.updateOne(
        { id: recordId },
        {
          $setOnInsert: {
            ...cleanPayload,
            id: recordId,
            hidden: Boolean(legacyDoc.hidden),
            sortOrder,
            createdAt: legacyDoc.createdAt || new Date(),
            updatedAt: legacyDoc.updatedAt || new Date(),
          },
        },
        { upsert: true },
      );
      touchedSections.add(section);
    }

    for (const sec of touchedSections) {
      await SeedMetaModel.updateOne(
        { section: sec },
        { $setOnInsert: { section: sec } },
        { upsert: true },
      );
      seededSections.add(sec);
    }

    const supportedSections = Object.keys(SECTION_MODELS);
    await legacyCollection.deleteMany({ section: { $in: supportedSections } });
    const remaining = await legacyCollection.countDocuments();
    if (remaining === 0) {
      await db.dropCollection("contentrecords").catch(() => {});
    }
  })().catch((err) => {
    legacyMigrationPromise = null;
    throw err;
  });

  return legacyMigrationPromise;
}

async function ensureSeeded(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) {
    throw new Error("Unsupported content section.");
  }
  const Model = getSectionModel(section);
  if (!Model || !isDbConnected() || seededSections.has(section)) return;

  await migrateLegacyContentCollections();

  const existingCount = await Model.countDocuments();
  if (existingCount > 0) {
    await SeedMetaModel.updateOne({ section }, { $setOnInsert: { section } }, { upsert: true });
    seededSections.add(section);
    return;
  }

  const alreadySeeded = await SeedMetaModel.findOne({ section }).lean();
  if (alreadySeeded) {
    seededSections.add(section);
    return;
  }

  const seedItems = INITIAL_SECTION_SEED[section] || [];
  if (seedItems.length > 0) {
    await Model.insertMany(
      seedItems.map((item, idx) => ({
        ...item,
        hidden: false,
        sortOrder: idx,
      })),
    );
  }
  await SeedMetaModel.updateOne({ section }, { $setOnInsert: { section } }, { upsert: true });
  seededSections.add(section);
}

export async function listPublicSection(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    return getMemorySection(section)
      .filter((entry) => !entry.hidden)
      .map((entry) => extractCleanItem(entry, false));
  }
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
  const items = docs.map((doc) => extractCleanItem(doc, false));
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
  const sections = Object.keys(SECTION_PERMISSIONS);
  const counts = {};
  for (const s of sections) counts[s] = { total: 0, published: 0, hidden: 0 };

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    for (const s of sections) {
      const list = getMemorySection(s);
      const hidden = list.filter((e) => e.hidden).length;
      counts[s] = { total: list.length, published: list.length - hidden, hidden };
    }
    return counts;
  }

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
  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    return getMemorySection(section).map((entry) => extractCleanItem(entry, true));
  }
  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const docs = await Model.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs.map((doc) => extractCleanItem(doc, true));
}

export async function createSectionItem(section, rawInput, options = {}) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  const baseLabel = rawInput?.title || rawInput?.question || rawInput?.author || section;
  const id = makeRecordId(baseLabel);
  const payload = normalizeSectionPayload(section, rawInput, id);
  const initialHidden = Boolean(options.initialHidden);
  const isDraft = Boolean(options.isDraft);

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    const list = getMemorySection(section);
    const minSort = list.reduce((min, e) => Math.min(min, e.sortOrder ?? 0), 0);
    const entry = {
      ...structuredClone(payload),
      hidden: initialHidden,
      ...(isDraft ? { isDraft: true } : {}),
      sortOrder: minSort - 1,
    };
    list.unshift(entry);
    return extractCleanItem(entry, true);
  }

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const minDoc = await Model.findOne().sort({ sortOrder: 1 }).lean();
  const sortOrder = minDoc ? (minDoc.sortOrder ?? 0) - 1 : 0;
  const created = await Model.create({
    ...payload,
    hidden: initialHidden,
    ...(isDraft ? { isDraft: true } : {}),
    sortOrder,
  });
  invalidateSectionCache(section);
  return extractCleanItem(created.toObject(), true);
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
  const basePayload = normalizeSectionPayload(section, rawInput, id);
  const preserveNotice = Boolean(options.preserveNoticeDisplay);

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.id === id);
    if (idx === -1) return undefined;
    const prev = list[idx];
    const payload = applyPreservedNoticeDisplay(basePayload, prev, section, preserveNotice);
    list[idx] = {
      ...structuredClone(payload),
      hidden: Boolean(prev.hidden),
      ...(prev.isDraft ? { isDraft: true } : {}),
      sortOrder: prev.sortOrder,
    };
    return extractCleanItem(list[idx], true);
  }

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const filter = buildRecordFilter(id);
  const existing = await Model.findOne(filter).lean();
  if (!existing) return undefined;

  const payload = applyPreservedNoticeDisplay(basePayload, existing, section, preserveNotice);
  const replacement = {
    ...payload,
    id: existing.id || payload.id,
    hidden: Boolean(existing.hidden),
    ...(existing.isDraft ? { isDraft: true } : {}),
    sortOrder: typeof existing.sortOrder === "number" ? existing.sortOrder : 0,
    createdAt: existing.createdAt || new Date(),
    updatedAt: new Date(),
  };
  await Model.replaceOne({ _id: getDocObjectId(existing) }, replacement);
  invalidateSectionCache(section);
  return extractCleanItem(replacement, true);
}

export async function setSectionItemNoticeDisplay(section, id, rawMode) {
  if (section !== "news" && section !== "events") return null;
  const noticeDisplay = normalizeNoticeDisplay(rawMode);

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.id === id);
    if (idx === -1) return undefined;
    if (noticeDisplay === "auto") {
      Reflect.deleteProperty(list[idx], "noticeDisplay");
    } else {
      list[idx].noticeDisplay = noticeDisplay;
    }
    return extractCleanItem(list[idx], true);
  }

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const updateOp =
    noticeDisplay === "auto" ? { $unset: { noticeDisplay: "" } } : { $set: { noticeDisplay } };
  const updated = await Model.findOneAndUpdate(buildRecordFilter(id), updateOp, {
    returnDocument: "after",
  }).lean();
  if (!updated) return undefined;
  invalidateSectionCache(section);
  return extractCleanItem(updated, true);
}

export async function setSectionItemVisibility(section, id, hidden) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.id === id);
    if (idx === -1) return undefined;
    list[idx].hidden = Boolean(hidden);
    if (!hidden) {
      Reflect.deleteProperty(list[idx], "isDraft");
    }
    return extractCleanItem(list[idx], true);
  }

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
  return extractCleanItem(updated, true);
}

export async function deleteSectionItem(section, id) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;

  if (!isDbConnected()) {
    assertMemoryFallbackAllowed();
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.id === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    return true;
  }

  await ensureSeeded(section);
  const Model = getSectionModel(section);
  const result = await Model.deleteOne(buildRecordFilter(id));
  if (result.deletedCount > 0) invalidateSectionCache(section);
  return result.deletedCount > 0;
}
