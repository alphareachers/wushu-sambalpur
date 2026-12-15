import mongoose from "mongoose";
import { ContentRecordModel, SeedMetaModel } from "../models/ContentRecord.js";
import { INITIAL_SECTION_SEED } from "./seedData.js";
import { makeRecordId, normalizeSectionPayload, SECTION_PERMISSIONS } from "./validators.js";

const memoryStore = new Map();

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

function getMemorySection(section) {
  if (!memoryStore.has(section)) {
    const initial = (INITIAL_SECTION_SEED[section] || []).map((item, idx) => ({
      recordId: item.id,
      hidden: false,
      sortOrder: idx,
      payload: structuredClone(item),
    }));
    memoryStore.set(section, initial);
  }
  return memoryStore.get(section);
}

export function resetMemoryStoreForTests() {
  memoryStore.clear();
}

async function ensureSeeded(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) {
    throw new Error("Unsupported content section.");
  }
  if (!isDbConnected()) return;

  const alreadySeeded = await SeedMetaModel.findOne({ section }).lean();
  if (alreadySeeded) return;

  const existingCount = await ContentRecordModel.countDocuments({ section });
  if (existingCount === 0) {
    const seedItems = INITIAL_SECTION_SEED[section] || [];
    if (seedItems.length > 0) {
      await ContentRecordModel.insertMany(
        seedItems.map((item, idx) => ({
          section,
          recordId: item.id,
          hidden: false,
          sortOrder: idx,
          payload: item,
        })),
      );
    }
  }
  await SeedMetaModel.updateOne({ section }, { $setOnInsert: { section } }, { upsert: true });
}

export async function listPublicSection(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  if (!isDbConnected()) {
    return getMemorySection(section)
      .filter((entry) => !entry.hidden)
      .map((entry) => structuredClone(entry.payload));
  }
  await ensureSeeded(section);
  const docs = await ContentRecordModel.find({ section, hidden: false })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  return docs.map((doc) => doc.payload);
}

export async function listAdminSection(section) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  if (!isDbConnected()) {
    return getMemorySection(section).map((entry) => ({
      ...structuredClone(entry.payload),
      hidden: entry.hidden,
    }));
  }
  await ensureSeeded(section);
  const docs = await ContentRecordModel.find({ section })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  return docs.map((doc) => ({ ...doc.payload, hidden: Boolean(doc.hidden) }));
}

export async function createSectionItem(section, rawInput) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  const baseLabel = rawInput?.title || rawInput?.question || rawInput?.author || section;
  const id = makeRecordId(baseLabel);
  const payload = normalizeSectionPayload(section, rawInput, id);

  if (!isDbConnected()) {
    const list = getMemorySection(section);
    const entry = { recordId: id, hidden: false, sortOrder: list.length, payload };
    list.unshift(entry);
    return { ...structuredClone(payload), hidden: false };
  }

  await ensureSeeded(section);
  const minDoc = await ContentRecordModel.findOne({ section }).sort({ sortOrder: 1 }).lean();
  const sortOrder = minDoc ? minDoc.sortOrder - 1 : 0;
  const created = await ContentRecordModel.create({
    section,
    recordId: id,
    hidden: false,
    sortOrder,
    payload,
  });
  return { ...created.payload, hidden: Boolean(created.hidden) };
}

export async function updateSectionItem(section, id, rawInput) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;
  const payload = normalizeSectionPayload(section, rawInput, id);

  if (!isDbConnected()) {
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.recordId === id);
    if (idx === -1) return undefined;
    list[idx] = { ...list[idx], payload };
    return { ...structuredClone(payload), hidden: list[idx].hidden };
  }

  await ensureSeeded(section);
  const updated = await ContentRecordModel.findOneAndUpdate(
    { section, recordId: id },
    { $set: { payload } },
    { returnDocument: "after" },
  ).lean();
  if (!updated) return undefined;
  return { ...updated.payload, hidden: Boolean(updated.hidden) };
}

export async function setSectionItemVisibility(section, id, hidden) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;

  if (!isDbConnected()) {
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.recordId === id);
    if (idx === -1) return undefined;
    list[idx].hidden = Boolean(hidden);
    return { ...structuredClone(list[idx].payload), hidden: list[idx].hidden };
  }

  await ensureSeeded(section);
  const updated = await ContentRecordModel.findOneAndUpdate(
    { section, recordId: id },
    { $set: { hidden: Boolean(hidden) } },
    { returnDocument: "after" },
  ).lean();
  if (!updated) return undefined;
  return { ...updated.payload, hidden: Boolean(updated.hidden) };
}

export async function deleteSectionItem(section, id) {
  if (!Object.hasOwn(SECTION_PERMISSIONS, section)) return null;

  if (!isDbConnected()) {
    const list = getMemorySection(section);
    const idx = list.findIndex((entry) => entry.recordId === id);
    if (idx === -1) return false;
    list.splice(idx, 1);
    return true;
  }

  await ensureSeeded(section);
  const result = await ContentRecordModel.deleteOne({ section, recordId: id });
  return result.deletedCount > 0;
}
