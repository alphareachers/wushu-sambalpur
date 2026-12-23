import mongoose from "mongoose";
import { EnquiryModel } from "../models/Enquiry.js";
import { cleanText } from "./validators.js";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const HAS_LETTER_RE = /[A-Za-z]/;
const REPEATED_DIGITS_RE = /^(\d)\1+$/;

const memoryEnquiries = new Map();
let memSeq = 1;

function useMongo() {
  return mongoose.connection.readyState === 1;
}

function assertEnquiryMemoryAllowed() {
  if (useMongo()) return;
  if (process.env.NODE_ENV !== "test") {
    const err = new Error("Database is temporarily unavailable. Please try again shortly.");
    err.status = 503;
    throw err;
  }
}

function normalizeIndianPhone(raw) {
  const cleaned = cleanText(raw, 30);
  if (!cleaned) return "";
  let digits = cleaned.replace(/\D/g, "");
  if (cleaned.startsWith("+91")) digits = digits.slice(2);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length !== 10 || REPEATED_DIGITS_RE.test(digits)) return "";
  return `+91 ${digits}`;
}

export function validateEnquiryBody(body) {
  const senderName = cleanText(body?.senderName, 100);
  const email = cleanText(body?.email, 120).toLowerCase();
  const normalizedPhone = normalizeIndianPhone(body?.phone);
  const topic = cleanText(body?.topic || "General Enquiry", 80);
  const dojoDetails = cleanText(body?.dojoDetails, 140);
  const message = cleanText(body?.message, 1500);

  if (!senderName || senderName.length < 2 || !HAS_LETTER_RE.test(senderName)) {
    return { ok: false, error: "Please enter a valid full name." };
  }
  if (!normalizedPhone) {
    return { ok: false, error: "Please enter a valid 10-digit Indian phone number." };
  }
  if (email && (email.includes("..") || !EMAIL_RE.test(email))) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!message || message.length < 10) {
    return { ok: false, error: "Message must be between 10 and 1500 characters." };
  }
  if (body?.consentAccepted !== true) {
    return {
      ok: false,
      error: "Please accept the Privacy Policy consent before submitting your enquiry.",
    };
  }

  return {
    ok: true,
    data: {
      senderName,
      phone: normalizedPhone,
      email,
      topic: topic || "General Enquiry",
      dojoDetails,
      message,
      consentAccepted: true,
      consentTimestamp: new Date().toISOString(),
    },
  };
}

export async function createEnquiryRecord(validData) {
  if (useMongo()) {
    const created = await EnquiryModel.create({
      ...validData,
      status: "new",
      notes: "",
    });
    const obj = created.toObject();
    return { ...obj, id: String(obj._id), createdAt: created.createdAt?.toISOString() };
  }
  assertEnquiryMemoryAllowed();
  const id = `enq-${memSeq++}`;
  const doc = {
    id,
    ...validData,
    status: "new",
    notes: "",
    createdAt: new Date().toISOString(),
  };
  memoryEnquiries.set(id, doc);
  return doc;
}

export async function listEnquiryRecords() {
  if (useMongo()) {
    const items = await EnquiryModel.find({}).sort({ createdAt: -1 }).lean();
    return items.map((d) => ({
      ...d,
      id: String(d._id),
      createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : undefined,
    }));
  }
  assertEnquiryMemoryAllowed();
  return [...memoryEnquiries.values()].toSorted((a, b) =>
    (b.createdAt || "").localeCompare(a.createdAt || ""),
  );
}

export async function updateEnquiryRecord(id, { status, notes }) {
  if (useMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const updatePayload = notes !== undefined ? { status, notes } : { status };
    const updated = await EnquiryModel.findByIdAndUpdate(id, updatePayload, { new: true }).lean();
    if (!updated) return null;
    return {
      ...updated,
      id: String(updated._id),
      createdAt: updated.createdAt ? new Date(updated.createdAt).toISOString() : undefined,
    };
  }
  assertEnquiryMemoryAllowed();
  const existing = memoryEnquiries.get(id);
  if (!existing) return null;
  const updated = {
    ...existing,
    status,
    notes: notes !== undefined ? notes : existing.notes,
  };
  memoryEnquiries.set(id, updated);
  return updated;
}

export async function deleteEnquiryRecord(id) {
  if (useMongo()) {
    if (!mongoose.isValidObjectId(id)) return null;
    const deleted = await EnquiryModel.findByIdAndDelete(id).lean();
    if (!deleted) return null;
    return { ...deleted, id: String(deleted._id) };
  }
  assertEnquiryMemoryAllowed();
  const target = memoryEnquiries.get(id);
  if (!target) return null;
  memoryEnquiries.delete(id);
  return target;
}

export async function getEnquiryStats() {
  if (useMongo()) {
    const [total, newCount, inReviewCount, resolvedCount] = await Promise.all([
      EnquiryModel.countDocuments(),
      EnquiryModel.countDocuments({ status: "new" }),
      EnquiryModel.countDocuments({ status: "in_review" }),
      EnquiryModel.countDocuments({ status: "resolved" }),
    ]);
    return { total, newCount, inReviewCount, resolvedCount };
  }
  assertEnquiryMemoryAllowed();
  const list = [...memoryEnquiries.values()];
  return {
    total: list.length,
    newCount: list.filter((e) => e.status === "new").length,
    inReviewCount: list.filter((e) => e.status === "in_review").length,
    resolvedCount: list.filter((e) => e.status === "resolved").length,
  };
}

export function resetEnquiriesForTests() {
  memoryEnquiries.clear();
  memSeq = 1;
}
