import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { hashPassword } from "../auth/passwords.js";
import {
  createAdminAccount,
  createRoleRecord,
  ensureBootstrapped,
  resetRbacBootstrapForTests,
  verifyAndLoginAdmin,
} from "../services/rbac/rbacStore.js";
import {
  isSessionRevoked,
  registerActiveSession,
  revokeSessionId,
  validateAndTouchSession,
} from "../auth/tokens.js";
import { connectDB } from "../config/db.js";
import {
  createEnquiryRecord,
  listEnquiryRecords,
  updateEnquiryRecord,
  validateEnquiryBody,
} from "../content/enquiryStore.js";
import {
  createSectionItem,
  deleteSectionItem,
  invalidateSectionCache,
  listPublicSection,
  resetStoreCacheForTests,
  setSectionItemNoticeDisplay,
  setSectionItemVisibility,
} from "../content/store.js";
import {
  clearTestimonialPendingState,
  submitPendingTestimonial,
} from "../content/testimonialStore.js";
import { ActiveSessionModel } from "../models/ActiveSession.js";
import { NewsModel, TestimonialModel } from "../models/ContentRecord.js";
import { RevokedSessionModel } from "../models/RevokedSession.js";

const BINARY_CACHE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../node_modules/.cache/mongodb-binaries",
);

async function runWithEnv(overrides, fn) {
  const previous = {};
  for (const [k, v] of Object.entries(overrides)) {
    previous[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return await fn();
  } finally {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test(
  "Mongoose models, indexes, $unset updates, RBAC, sessions, and enquiries persist against real MongoDB",
  { timeout: 120000 },
  async () => {
    resetStoreCacheForTests();
    resetRbacBootstrapForTests();

    const mongod = await MongoMemoryServer.create({
      binary: { downloadDir: BINARY_CACHE_DIR },
    });

    try {
      await connectDB(mongod.getUri());

      await runWithEnv(
        {
          ADMIN_EMAIL: "district@sambalpurwushu.org",
          ADMIN_PASSWORD_HASH: hashPassword("DistrictPass#2026"),
          ADMIN_ROLE: "district_admin",
        },
        async () => {
          // 1. Draft creation + $unset(isDraft) + noticeDisplay $unset(auto) + delete
          const draftNews = await createSectionItem(
            "news",
            {
              title: "Mongo Integration Draft Report",
              category: "Championship",
              date: "2026-08-15",
              summary: "Persisted directly into the dedicated Mongoose news collection.",
              content: "Full persisted report body for Mongoose integration verification.",
              image: { src: "/images/news/featured.webp", alt: "News preview" },
            },
            { initialHidden: true, isDraft: true },
          );
          assert.equal(draftNews.hidden, true);
          assert.equal(draftNews.isDraft, true);

          const beforePublishPublic = await listPublicSection("news");
          assert.equal(
            beforePublishPublic.some((item) => item.id === draftNews.id),
            false,
          );

          await setSectionItemVisibility("news", draftNews.id, false);
          const storedAfterPublish = await NewsModel.findOne({ id: draftNews.id }).lean();
          assert.equal(storedAfterPublish.hidden, false);
          assert.equal(storedAfterPublish.isDraft, undefined);

          await setSectionItemNoticeDisplay("news", draftNews.id, "show");
          assert.equal(
            (await NewsModel.findOne({ id: draftNews.id }).lean()).noticeDisplay,
            "show",
          );
          await setSectionItemNoticeDisplay("news", draftNews.id, "auto");
          assert.equal(
            (await NewsModel.findOne({ id: draftNews.id }).lean()).noticeDisplay,
            undefined,
          );

          invalidateSectionCache("news");
          const afterPublishPublic = await listPublicSection("news");
          assert.equal(
            afterPublishPublic.some((item) => item.id === draftNews.id),
            true,
          );
          assert.equal(await deleteSectionItem("news", draftNews.id), true);

          // 2. Testimonial pending state & approval in MongoDB
          const pending = await submitPendingTestimonial({
            author: "Rohan Das",
            role: "Senior Athlete, Hirakud",
            tag: "Athlete",
            quote: "Real MongoDB moderation persistence keeps testimonials verified.",
          });
          const pendingDoc = await TestimonialModel.findOne({ id: pending.id }).lean();
          assert.equal(pendingDoc.hidden, true);
          assert.equal(pendingDoc.submissionStatus, "pending");

          await clearTestimonialPendingState(pending.id);
          await setSectionItemVisibility("testimonials", pending.id, false);
          const approvedDoc = await TestimonialModel.findOne({ id: pending.id }).lean();
          assert.equal(approvedDoc.hidden, false);
          assert.equal(approvedDoc.submissionStatus, undefined);

          // 3. RBAC bootstrap, duplicate constraints, and login against MongoDB
          await ensureBootstrapped();
          const roleRes = await createRoleRecord({
            name: "Mongo Content Editor",
            permissions: ["news.view", "news.create"],
          });
          assert.equal(roleRes.ok, true);

          const adminRes = await createAdminAccount({
            name: "Mongo Editor",
            email: "editor@sambalpurwushu.org",
            roleId: roleRes.role.id,
            isActive: true,
            passwordHash: hashPassword("EditorPass#2026"),
          });
          assert.equal(adminRes.ok, true);

          const dupAdmin = await createAdminAccount({
            name: "Duplicate Email",
            email: "editor@sambalpurwushu.org",
            roleId: roleRes.role.id,
          });
          assert.equal(dupAdmin.ok, false);

          const loginOk = await verifyAndLoginAdmin("editor@sambalpurwushu.org", "EditorPass#2026");
          assert.equal(loginOk.ok, true);

          // 4. Session tracking & TTL indexes in MongoDB
          const futureExp = Math.floor(Date.now() / 1000) + 600;
          const sid = "mongo-session-id-1";
          await registerActiveSession(sid, loginOk.user.id, futureExp);
          const touchResult = await validateAndTouchSession({
            sid,
            sub: loginOk.user.id,
            exp: futureExp,
          });
          assert.equal(touchResult.ok, true);

          await revokeSessionId(sid, futureExp);
          assert.equal(await isSessionRevoked(sid), true);

          await Promise.all([RevokedSessionModel.syncIndexes(), ActiveSessionModel.syncIndexes()]);
          const revokedIndexes = await RevokedSessionModel.collection.indexes();
          const activeIndexes = await ActiveSessionModel.collection.indexes();
          assert.ok(revokedIndexes.some((idx) => idx.expireAfterSeconds === 0));
          assert.ok(activeIndexes.some((idx) => idx.expireAfterSeconds === 0));

          // 5. Enquiries collection & status updates
          const validatedEnquiry = validateEnquiryBody({
            senderName: "Kiran Patel",
            phone: "9876543210",
            email: "kiran@example.org",
            topic: "Training",
            message: "Testing Mongoose enquiry persistence and consent timestamps.",
            consentAccepted: true,
          });
          assert.equal(validatedEnquiry.ok, true);
          const enquiry = await createEnquiryRecord(validatedEnquiry.data);
          assert.equal(enquiry.consentAccepted, true);
          assert.ok(enquiry.consentTimestamp);

          const updatedEnquiry = await updateEnquiryRecord(enquiry.id, {
            status: "resolved",
            notes: "Verified against real MongoDB",
          });
          assert.equal(updatedEnquiry.status, "resolved");
          assert.equal((await listEnquiryRecords()).length, 1);
        },
      );
    } finally {
      await mongoose.disconnect();
      await mongod.stop();
    }

    await runWithEnv({ NODE_ENV: "production" }, async () => {
      await assert.rejects(
        () => listPublicSection("news"),
        (err) => err?.status === 503,
      );
    });
  },
);
