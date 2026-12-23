import mongoose from "mongoose";
import { getSectionModel, SECTION_MODELS, SeedMetaModel } from "../models/ContentRecord.js";
import { INITIAL_SECTION_SEED } from "./seedData.js";
import { SECTION_PERMISSIONS } from "./validators.js";

const memoryStore = new Map();
const seededSections = new Set();
let legacyMigrationPromise = null;

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function assertMemoryFallbackAllowed() {
  if (isDbConnected()) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

export function getDocObjectId(doc) {
  return Reflect.get(doc || {}, "_id");
}

export function extractCleanItem(doc, includeHidden = false, computeEventStatus = null) {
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
  if (computeEventStatus && copy.startDate && copy.venue !== undefined) {
    copy.status = computeEventStatus(copy);
  }
  return copy;
}

export function getMemorySection(section) {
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

export function resetSeedMigrationState() {
  memoryStore.clear();
  seededSections.clear();
  legacyMigrationPromise = null;
}

export async function migrateLegacyContentCollections(computeEventStatus = null) {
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

      const cleanPayload = extractCleanItem(legacyDoc, false, computeEventStatus);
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

export async function ensureSeeded(section) {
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
