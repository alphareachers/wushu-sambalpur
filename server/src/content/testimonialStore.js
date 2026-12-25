import mongoose from "mongoose";
import { TestimonialModel } from "../models/ContentRecord.js";
import { createSectionItem, setSectionItemVisibility } from "./store.js";
import { cleanText, makeRecordId, normalizeSectionPayload } from "./validators.js";

const HAS_LETTER_RE = /[A-Za-z]/;
const pendingMemoryIds = new Set();

export function validateVisitorTestimonialBody(body) {
  const author = cleanText(body?.author, 120);
  const role = cleanText(body?.role, 140);
  const tag = cleanText(body?.tag || "Athlete", 60);
  const quote = cleanText(body?.quote, 800);

  if (!author || author.length < 2 || !HAS_LETTER_RE.test(author)) {
    return { ok: false, error: "Please enter your valid full name." };
  }
  if (!role || role.length < 2 || !HAS_LETTER_RE.test(role)) {
    return { ok: false, error: "Please enter your role or affiliation." };
  }
  if (!tag || tag.length < 2 || !HAS_LETTER_RE.test(tag)) {
    return { ok: false, error: "Please choose a valid category." };
  }
  if (!quote || quote.length < 15 || !HAS_LETTER_RE.test(quote)) {
    return { ok: false, error: "Testimonial must be between 15 and 800 characters." };
  }
  if (body?.consentAccepted !== true) {
    return {
      ok: false,
      error: "Please accept the Privacy Policy consent before submitting your testimonial.",
    };
  }

  return {
    ok: true,
    data: { author, role, tag, quote },
  };
}

export async function submitPendingTestimonial(rawInput) {
  if (mongoose.connection.readyState !== 1) {
    const created = await createSectionItem("testimonials", rawInput);
    const hiddenCopy = await setSectionItemVisibility("testimonials", created.id, true);
    pendingMemoryIds.add(hiddenCopy.id);
    return { ...hiddenCopy, submissionStatus: "pending" };
  }

  const id = makeRecordId(rawInput.author || "testimonial");
  const payload = normalizeSectionPayload("testimonials", rawInput, id);
  const minDoc = await TestimonialModel.findOne().sort({ sortOrder: 1 }).lean();
  const sortOrder = minDoc ? (minDoc.sortOrder ?? 0) - 1 : 0;
  const created = await TestimonialModel.create({
    ...payload,
    hidden: true,
    submissionStatus: "pending",
    sortOrder,
  });
  return { ...payload, id: created.id, hidden: true, submissionStatus: "pending" };
}

export function annotatePendingTestimonials(items) {
  if (mongoose.connection.readyState === 1 || !Array.isArray(items)) return items;
  return items.map((item) =>
    item.hidden && pendingMemoryIds.has(item.id) ? { ...item, submissionStatus: "pending" } : item,
  );
}

export async function clearTestimonialPendingState(id) {
  pendingMemoryIds.delete(id);
  if (mongoose.connection.readyState !== 1) return;
  await TestimonialModel.updateOne({ id }, { $unset: { submissionStatus: "" } });
}
