import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import {
  createAdminAccount,
  createRoleRecord,
  resetRbacMemoryForTests,
} from "../auth/rbacStore.js";
import { createSessionToken, formatSessionCookie } from "../auth/tokens.js";
import { resetMemoryStoreForTests } from "../content/store.js";
import { disconnectMongoForTest, registerMongoTestHooks } from "../test/mongoTestServer.js";
import { clearAuthRateLimitForTests } from "./auth.js";

registerMongoTestHooks();

async function withServer(run) {
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  try {
    return await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

function withEnv(overrides, fn) {
  const previous = {};
  for (const [k, v] of Object.entries(overrides)) {
    previous[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  return fn().finally(() => {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test("admin content API supports create, edit, hide/show, and delete synced with public endpoint", async () => {
  resetMemoryStoreForTests();
  clearAuthRateLimitForTests();
  const samplePass = "WushuTestPass#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-content-secret-key",
    },
    () =>
      withServer(async (baseUrl) => {
        const login = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@sambalpurwushu.org",
            password: samplePass,
          }),
        });
        assert.equal(login.status, 200);
        const cookie = login.headers.get("set-cookie").split(";")[0];

        const createRes = await fetch(`${baseUrl}/api/admin/content/news`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "District Selection Camp Announced",
            date: "2026-12-20",
            summary: "Camp dates announced for Sambalpur unit.",
            body: "Detailed schedule for athletes.",
          }),
        });
        assert.equal(createRes.status, 201);
        const { item } = await createRes.json();
        assert.equal(item.title, "District Selection Camp Announced");

        const publicList1 = await (await fetch(`${baseUrl}/api/content/news`)).json();
        assert.ok(publicList1.items.some((n) => n.id === item.id));

        const editRes = await fetch(`${baseUrl}/api/admin/content/news/${item.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "Updated Camp Announced",
            date: "2026-12-21",
            summary: "Updated summary.",
            body: "Updated body.",
          }),
        });
        assert.equal(editRes.status, 200);
        assert.equal((await editRes.json()).item.title, "Updated Camp Announced");

        const hideRes = await fetch(`${baseUrl}/api/admin/content/news/${item.id}/visibility`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({ hidden: true }),
        });
        assert.equal(hideRes.status, 200);
        assert.equal((await hideRes.json()).item.hidden, true);

        const publicList2 = await (await fetch(`${baseUrl}/api/content/news`)).json();
        assert.ok(!publicList2.items.some((n) => n.id === item.id));

        const deleteRes = await fetch(`${baseUrl}/api/admin/content/news/${item.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: cookie },
        });
        assert.equal(deleteRes.status, 200);

        const adminList = await (
          await fetch(`${baseUrl}/api/admin/content/news`, { headers: { Cookie: cookie } })
        ).json();
        assert.ok(!adminList.items.some((n) => n.id === item.id));
      }),
  );
});

test("admin content API enforces permission keys, dedicated section views, and rejects unsafe URLs or cycles", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  const secret = "test-content-secret-key";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
    },
    () =>
      withServer(async (baseUrl) => {
        const mediaRole = await createRoleRecord({
          name: "Gallery Contributor",
          description: "Can upload gallery images only",
          permissions: ["gallery.view", "gallery.upload_images"],
        });
        assert.equal(mediaRole.ok, true);

        const mediaUser = await createAdminAccount({
          name: "Media User",
          email: "m@test.org",
          roleId: mediaRole.role.id,
          isActive: true,
          passwordHash: hashPassword("MediaPass#2026"),
        });
        assert.equal(mediaUser.ok, true);

        const mediaToken = createSessionToken(
          { id: mediaUser.admin.id, email: mediaUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const mediaCookie = formatSessionCookie(mediaToken).split(";")[0];

        const forbiddenTestimonials = await fetch(`${baseUrl}/api/admin/content/testimonials`, {
          headers: { Cookie: mediaCookie },
        });
        assert.equal(forbiddenTestimonials.status, 403);

        const forbiddenFaqs = await fetch(`${baseUrl}/api/admin/content/faqs`, {
          headers: { Cookie: mediaCookie },
        });
        assert.equal(forbiddenFaqs.status, 403);

        const forbiddenNews = await fetch(`${baseUrl}/api/admin/content/news`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: mediaCookie,
          },
          body: JSON.stringify({ title: "No Perm", date: "2026-12-20", summary: "Blocked" }),
        });
        assert.equal(forbiddenNews.status, 403);

        const forbiddenVideo = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: mediaCookie,
          },
          body: JSON.stringify({
            title: "Blocked Video",
            date: "2026-12-20",
            summary: "Missing upload_videos perm",
            kind: "video",
            videoUrl: "https://example.com/video.mp4",
          }),
        });
        assert.equal(forbiddenVideo.status, 403);

        const unsafeUrl = ["java", "script:alert(1)"].join("");
        const unsafeGallery = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: mediaCookie,
          },
          body: JSON.stringify({
            title: "Bad URL",
            date: "2026-12-20",
            summary: "Unsafe script link",
            image: { src: unsafeUrl },
          }),
        });
        assert.equal(unsafeGallery.status, 400);

        const protocolRelativeGallery = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: mediaCookie,
          },
          body: JSON.stringify({
            title: "Protocol Relative URL",
            date: "2026-12-20",
            summary: "Blocked protocol-relative image link",
            image: { src: "//evil.com/x.png" },
          }),
        });
        assert.equal(protocolRelativeGallery.status, 400);

        const missingCsrfHeader = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: mediaCookie },
          body: JSON.stringify({
            title: "Missing CSRF Header",
            date: "2026-12-20",
            summary: "Should reject 403",
          }),
        });
        assert.equal(missingCsrfHeader.status, 403);

        // Circular member hierarchy guard
        const memberRole = await createRoleRecord({
          name: "Members Admin",
          permissions: ["members.view", "members.create", "members.edit"],
        });
        const memberUser = await createAdminAccount({
          name: "Members User",
          email: "members@test.org",
          roleId: memberRole.role.id,
          isActive: true,
          passwordHash: hashPassword("MemberPass#2026"),
        });
        const memberToken = createSessionToken(
          { id: memberUser.admin.id, email: memberUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const memberCookie = formatSessionCookie(memberToken).split(";")[0];

        const memA = await (
          await fetch(`${baseUrl}/api/admin/content/members`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: memberCookie,
            },
            body: JSON.stringify({
              title: "Coach Alpha",
              designation: "Executive Lead",
              bio: "Leads district coaching.",
            }),
          })
        ).json();
        const memB = await (
          await fetch(`${baseUrl}/api/admin/content/members`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: memberCookie,
            },
            body: JSON.stringify({
              title: "Coach Beta",
              designation: "Assistant Coach",
              bio: "Supports training camps.",
              reportsTo: memA.item.id,
            }),
          })
        ).json();

        const selfCycle = await fetch(`${baseUrl}/api/admin/content/members/${memA.item.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: memberCookie,
          },
          body: JSON.stringify({
            title: "Coach Alpha",
            designation: "Executive Lead",
            bio: "Leads district coaching.",
            reportsTo: memA.item.id,
          }),
        });
        assert.equal(selfCycle.status, 400);

        const circularLoop = await fetch(`${baseUrl}/api/admin/content/members/${memA.item.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: memberCookie,
          },
          body: JSON.stringify({
            title: "Coach Alpha",
            designation: "Executive Lead",
            bio: "Leads district coaching.",
            reportsTo: memB.item.id,
          }),
        });
        assert.equal(circularLoop.status, 400);
      }),
  );
});

test("store.js throws 503 when MongoDB is disconnected outside NODE_ENV=test", async () => {
  await disconnectMongoForTest();
  const { listPublicSection, createSectionItem } = await import("../content/store.js");
  await withEnv({ NODE_ENV: "production" }, async () => {
    await assert.rejects(
      () => listPublicSection("news"),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () =>
        createSectionItem("news", {
          title: "Outage Test",
          date: "2026-12-20",
          summary: "Should not silently fall back to memory",
        }),
      (err) => err instanceof Error && err.status === 503,
    );
  });
});

test("each website content section maps to its own dedicated MongoDB collection", async () => {
  const { getSectionModel, SECTION_COLLECTION_CONFIG } = await import("../models/ContentRecord.js");
  for (const [section, cfg] of Object.entries(SECTION_COLLECTION_CONFIG)) {
    const Model = getSectionModel(section);
    assert.ok(Model, `Missing model for ${section}`);
    assert.equal(Model.collection.name, cfg.collectionName);
    assert.equal(Model.collection.name, section);
  }
});
