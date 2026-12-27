import mongoose from "mongoose";
import { requireDb } from "../config/db.js";
import { EnquiryModel } from "../models/Enquiry.js";
import { cleanText } from "./validators.js";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const HAS_LETTER_RE = /[A-Za-z]/;
const REPEATED_DIGITS_RE = /^(\d)\1+$/;

function normalizeIndianPhone(raw) {
  const cleaned = cleanText(raw, 30);
  if (!cleaned) return "";
  let digits = cleaned.replace(/\D/g, "");
  if (cleaned.startsWith("+91")) digits = digits.slice(2);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits) || REPEATED_DIGITS_RE.test(digits)) {
    return "";
  }
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

export function validateEnquiryBody(body) {
  const senderName = cleanText(body?.senderName, 100);
  const normalizedPhone = normalizeIndianPhone(body?.phone);
  const email = cleanText(body?.email, 120).toLowerCase();
  const topic = cleanText(body?.topic, 80);
  const dojoDetails = cleanText(body?.dojoDetails, 140);
  const message = cleanText(body?.message, 1500);

  if (!senderName || senderName.length < 2 || !HAS_LETTER_RE.test(senderName)) {
    return { ok: false, error: "Please enter a valid full name." };
  }
  if (!normalizedPhone) {
    return { ok: false, error: "Please enter a valid 10-digit Indian mobile number." };
  }
  if (email && !EMAIL_RE.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (!message || message.length < 10 || !HAS_LETTER_RE.test(message)) {
    return { ok: false, error: "Please enter an enquiry message (at least 10 characters)." };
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
  requireDb();
  const created = await EnquiryModel.create({
    ...validData,
    status: "new",
    notes: "",
  });
  const obj = created.toObject();
  return { ...obj, id: String(obj._id), createdAt: created.createdAt?.toISOString() };
}

export async function listEnquiryRecords() {
  requireDb();
  const items = await EnquiryModel.find({}).sort({ createdAt: -1 }).lean();
  return items.map((d) => ({
    ...d,
    id: String(d._id),
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : undefined,
  }));
}

export async function updateEnquiryRecord(id, { status, notes }) {
  requireDb();
  if (!mongoose.isValidObjectId(id)) return null;
  const updatePayload = notes !== undefined ? { status, notes } : { status };
  const updated = await EnquiryModel.findByIdAndUpdate(id, updatePayload, {
    returnDocument: "after",
  }).lean();
  if (!updated) return null;
  return {
    ...updated,
    id: String(updated._id),
    createdAt: updated.createdAt ? new Date(updated.createdAt).toISOString() : undefined,
  };
}

export async function deleteEnquiryRecord(id) {
  requireDb();
  if (!mongoose.isValidObjectId(id)) return null;
  const deleted = await EnquiryModel.findByIdAndDelete(id).lean();
  if (!deleted) return null;
  return { ...deleted, id: String(deleted._id) };
}

export async function getEnquiryStats() {
  requireDb();
  const [total, newCount, inReviewCount, resolvedCount] = await Promise.all([
    EnquiryModel.countDocuments(),
    EnquiryModel.countDocuments({ status: "new" }),
    EnquiryModel.countDocuments({ status: "in_review" }),
    EnquiryModel.countDocuments({ status: "resolved" }),
  ]);
  return { total, newCount, inReviewCount, resolvedCount };
}
