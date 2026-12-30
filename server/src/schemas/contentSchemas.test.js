import assert from "node:assert/strict";
import test from "node:test";
import { SECTION_MODELS } from "../models/ContentRecord.js";
import {
  buildAdminMetadataPayload,
  normalizeSectionWithSchema,
  ORDERED_SECTION_SCHEMAS,
} from "./index.js";

test("Every content section has an independent strict:true Mongoose schema", () => {
  assert.equal(ORDERED_SECTION_SCHEMAS.length, 8);
  const schemas = Object.values(SECTION_MODELS).map((model) => model.schema);
  assert.equal(new Set(schemas).size, 8);
  for (const model of Object.values(SECTION_MODELS)) {
    assert.equal(model.schema.get("strict"), true, `${model.modelName} must use strict: true`);
  }
});

test("Each section Zod schema validates valid inputs and rejects invalid inputs", () => {
  // 1. News
  const news = normalizeSectionWithSchema(
    "news",
    {
      title: "State Meet Result",
      date: "2026-12-28",
      summary: "Sambalpur won medals.",
    },
    "news-1",
  );
  assert.equal(news.body, "Sambalpur won medals.");
  assert.throws(
    () =>
      normalizeSectionWithSchema("news", { title: "Bad", date: "not-a-date", summary: "x" }, "n"),
    /YYYY-MM-DD/,
  );

  // 2. Events
  const event = normalizeSectionWithSchema(
    "events",
    {
      title: "Winter Camp",
      startDate: "2027-01-12",
      endDate: "2027-01-18",
      venue: "Indoor Hall",
      summary: "9-day camp",
    },
    "evt-1",
  );
  assert.equal(event.category, "Camps");
  assert.throws(
    () =>
      normalizeSectionWithSchema(
        "events",
        {
          title: "Inverted Dates",
          startDate: "2027-02-10",
          endDate: "2027-02-01",
          venue: "Hall",
          summary: "Invalid range",
        },
        "e",
      ),
    /on or after start date/,
  );

  // 3. Gallery
  const gallery = normalizeSectionWithSchema(
    "gallery",
    {
      title: "Mixed Gallery",
      date: "2026-12-28",
      summary: "Photos and video",
      media: [{ src: "sections/arena.webp", kind: "photo" }],
    },
    "gal-1",
  );
  assert.equal(gallery.type, "photos");
  assert.throws(
    () =>
      normalizeSectionWithSchema(
        "gallery",
        {
          title: "Bad Media",
          date: "2026-12-28",
          summary: "Bad external URL",
          media: [{ src: "https://evil.example.com/clip.mp4", kind: "video" }],
        },
        "g",
      ),
    /Cloudinary \/video\/upload\//,
  );

  // 4. Dojos
  const dojo = normalizeSectionWithSchema(
    "dojos",
    {
      title: "Main Dojo",
      locality: "Hans Nagar",
      location: "Kacheri Road",
      instructor: "Coach A",
      contact: "+91 99999 00001",
      training: "Mon-Sat",
    },
    "dojo-1",
  );
  assert.equal(dojo.image.src, "sections/dojo.webp");
  assert.throws(
    () => normalizeSectionWithSchema("dojos", { title: "Incomplete" }, "d"),
    /required/,
  );

  // 5. Members
  const member = normalizeSectionWithSchema(
    "members",
    { title: "Leader", designation: "President", bio: "District lead" },
    "member-1",
  );
  assert.equal(member.title, "Leader");
  assert.throws(
    () =>
      normalizeSectionWithSchema(
        "members",
        { title: "Self", designation: "Lead", bio: "Bio", reportsTo: "member-self" },
        "member-self",
      ),
    /cannot report to themselves/,
  );

  // 6. Recognitions
  const rec = normalizeSectionWithSchema(
    "recognitions",
    { title: "WAO", summary: "State body" },
    "rec-1",
  );
  assert.equal(rec.body, "State body");
  assert.throws(
    () =>
      normalizeSectionWithSchema(
        "recognitions",
        { title: "WAO", summary: "Summary", documentUrl: ["java", "script:alert(1)"].join("") },
        "r",
      ),
    /Document URL/,
  );

  // 7. Testimonials
  const testi = normalizeSectionWithSchema(
    "testimonials",
    { quote: "Great dojo.", author: "Athlete", role: "Senior", tag: "Taolu" },
    "t-1",
  );
  assert.equal(testi.author, "Athlete");
  assert.throws(
    () => normalizeSectionWithSchema("testimonials", { quote: "Only quote" }, "t"),
    /required/,
  );

  // 8. FAQs
  const faq = normalizeSectionWithSchema(
    "faqs",
    { question: "Age limit?", answer: "6+ years." },
    "faq-1",
  );
  assert.equal(faq.question, "Age limit?");
  assert.throws(() => normalizeSectionWithSchema("faqs", { question: "Missing answer" }, "f"));
});

test("buildAdminMetadataPayload centralizes all 8 sections, limits, permissions, and validation constants", () => {
  const meta = buildAdminMetadataPayload();
  assert.equal(meta.sections.length, 8);
  assert.equal(meta.fieldLimits.news.title.maxLength, 180);
  assert.equal(meta.fieldLimits.faqs.answer.maxLength, 2000);
  assert.ok(meta.permissions.includes("news.create"));
  assert.ok(meta.permissions.includes("gallery.upload_videos"));
  assert.ok(meta.imagePresets.length > 0);
  assert.ok(meta.validation.uploads.video.maxBytes > 0);
});
