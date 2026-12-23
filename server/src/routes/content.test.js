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
import { clearAuthRateLimitForTests } from "./auth.js";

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
            portal: "districtAdmin",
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

test("admin content API enforces permission keys and rejects unsafe URLs or bad dates", async () => {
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

        const mediaOnlyToken = createSessionToken(
          { id: mediaUser.admin.id, email: mediaUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const mediaCookie = formatSessionCookie(mediaOnlyToken).split(";")[0];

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
      }),
  );
});

test("store.js throws 503 when MongoDB is disconnected outside NODE_ENV=test", async () => {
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

test("Cloudinary media signing enforces permissions, CSRF, and never leaks API secret", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const secret = "cloudinary-test-secret";
  const cloudSecret = "super_private_cloudinary_secret";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
      CLOUDINARY_CLOUD_NAME: undefined,
      CLOUDINARY_API_KEY: undefined,
      CLOUDINARY_API_SECRET: undefined,
    },
    () =>
      withServer(async (baseUrl) => {
        const photoRole = await createRoleRecord({
          name: "Photo Uploader",
          description: "Can upload gallery images only",
          permissions: ["gallery.view", "gallery.upload_images"],
        });
        assert.equal(photoRole.ok, true);

        const photoUser = await createAdminAccount({
          name: "Photo Staff",
          email: "photo@test.org",
          roleId: photoRole.role.id,
          isActive: true,
          passwordHash: hashPassword("PhotoPass#2026"),
        });
        assert.equal(photoUser.ok, true);

        const photoToken = createSessionToken(
          { id: photoUser.admin.id, email: photoUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const photoCookie = formatSessionCookie(photoToken).split(";")[0];

        const statusUnconfigured = await fetch(`${baseUrl}/api/admin/media/status`, {
          headers: { Cookie: photoCookie },
        });
        assert.equal(statusUnconfigured.status, 200);
        assert.equal((await statusUnconfigured.json()).configured, false);

        const signUnconfigured = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: photoCookie,
          },
          body: JSON.stringify({ section: "gallery", resourceType: "image" }),
        });
        assert.equal(signUnconfigured.status, 503);

        await withEnv(
          {
            CLOUDINARY_CLOUD_NAME: "wushu-sambalpur-cloud",
            CLOUDINARY_API_KEY: "1234567890",
            CLOUDINARY_API_SECRET: cloudSecret,
            CLOUDINARY_UPLOAD_FOLDER: "wushu-sambalpur",
          },
          async () => {
            const statusReady = await fetch(`${baseUrl}/api/admin/media/status`, {
              headers: { Cookie: photoCookie },
            });
            assert.equal((await statusReady.json()).configured, true);

            const missingCsrf = await fetch(`${baseUrl}/api/admin/media/sign`, {
              method: "POST",
              headers: { "Content-Type": "application/json", Cookie: photoCookie },
              body: JSON.stringify({ section: "gallery", resourceType: "image" }),
            });
            assert.equal(missingCsrf.status, 403);

            const deniedVideoSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: photoCookie,
              },
              body: JSON.stringify({ section: "gallery", resourceType: "video" }),
            });
            assert.equal(deniedVideoSign.status, 403);

            const okImageSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: photoCookie,
              },
              body: JSON.stringify({ section: "gallery", resourceType: "image" }),
            });
            assert.equal(okImageSign.status, 200);
            const signed = await okImageSign.json();
            assert.equal(signed.cloudName, "wushu-sambalpur-cloud");
            assert.equal(signed.folder, "wushu-sambalpur/gallery/images");
            assert.ok(
              typeof signed.allowedFormats === "string" && signed.allowedFormats.length > 0,
            );
            assert.ok(typeof signed.signature === "string" && signed.signature.length === 40);
            assert.equal(JSON.stringify(signed).includes(cloudSecret), false);
          },
        );
      }),
  );
});

test("Website settings API controls per-page sponsors visibility and sanitizes invalid page keys", async () => {
  const { resetSiteSettingsMemoryForTests } = await import("../content/siteSettingsStore.js");
  resetSiteSettingsMemoryForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const samplePass = "WushuSettings#2026";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-settings-secret-key",
    },
    () =>
      withServer(async (baseUrl) => {
        const initialPublic = await fetch(`${baseUrl}/api/content/settings`);
        assert.equal(initialPublic.status, 200);
        const initialBody = await initialPublic.json();
        assert.equal(initialBody.settings.sponsorBarEnabled, true);
        assert.deepEqual(initialBody.settings.sponsorPages, ["home"]);

        const login = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "districtAdmin",
            email: "admin@sambalpurwushu.org",
            password: samplePass,
          }),
        });
        assert.equal(login.status, 200);
        const cookie = (login.headers.get("set-cookie") || "").split(";")[0];

        const updateRes = await fetch(`${baseUrl}/api/admin/settings`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            sponsorBarEnabled: true,
            sponsorPages: ["events", "gallery", "events", "invalid-page-key"],
          }),
        });
        assert.equal(updateRes.status, 200);
        const updatedJson = await updateRes.json();
        assert.deepEqual(updatedJson.settings.sponsorPages, ["events", "gallery"]);

        const publicAfterUpdate = await (await fetch(`${baseUrl}/api/content/settings`)).json();
        assert.deepEqual(publicAfterUpdate.settings.sponsorPages, ["events", "gallery"]);

        const clearPagesRes = await fetch(`${baseUrl}/api/admin/settings`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            sponsorBarEnabled: true,
            sponsorPages: [],
          }),
        });
        assert.equal(clearPagesRes.status, 200);
        assert.deepEqual((await clearPagesRes.json()).settings.sponsorPages, []);
      }),
  );
});

test("notice display controls enforce notices.manage permission and preserve pinned notices on edit", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  const secret = "test-notice-rbac-secret";

  await withEnv(
    {
      ADMIN_EMAIL: "super@test.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
    },
    () =>
      withServer(async (baseUrl) => {
        const editorRole = await createRoleRecord({
          name: "Plain Editor",
          description: "Edits news without notice override permission",
          permissions: ["news.view", "news.edit", "events.view", "events.edit"],
        });
        assert.equal(editorRole.ok, true);
        const editorUser = await createAdminAccount({
          name: "Plain Editor",
          email: "editor-no-notice@test.org",
          roleId: editorRole.role.id,
          isActive: true,
          passwordHash: hashPassword("EditorPass#2026"),
        });
        assert.equal(editorUser.ok, true);

        const noticeRole = await createRoleRecord({
          name: "Notice Coordinator",
          description: "Can curate public notices",
          permissions: ["news.view", "news.edit", "events.view", "notices.manage"],
        });
        const noticeUser = await createAdminAccount({
          name: "Notice Coordinator",
          email: "notice-mgr@test.org",
          roleId: noticeRole.role.id,
          isActive: true,
          passwordHash: hashPassword("NoticePass#2026"),
        });
        assert.equal(noticeUser.ok, true);

        const editorToken = createSessionToken(
          { id: editorUser.admin.id, email: editorUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const editorCookie = formatSessionCookie(editorToken).split(";")[0];

        const noticeToken = createSessionToken(
          { id: noticeUser.admin.id, email: noticeUser.admin.email, tokenVersion: 0 },
          secret,
        );
        const noticeCookie = formatSessionCookie(noticeToken).split(";")[0];

        const deniedPatch = await fetch(
          `${baseUrl}/api/admin/content/news/dibyakanti-oram/notice`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: editorCookie,
            },
            body: JSON.stringify({ noticeDisplay: "show" }),
          },
        );
        assert.equal(deniedPatch.status, 403);

        const deniedPutOverride = await fetch(`${baseUrl}/api/admin/content/news/dibyakanti-oram`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "Sambalpur Athlete Honoured",
            date: "2024-08-01",
            summary: "Earned National Bronze medals.",
            noticeDisplay: "show",
          }),
        });
        assert.equal(deniedPutOverride.status, 403);

        const okPin = await fetch(`${baseUrl}/api/admin/content/news/dibyakanti-oram/notice`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: noticeCookie,
          },
          body: JSON.stringify({ noticeDisplay: "show" }),
        });
        assert.equal(okPin.status, 200);
        assert.equal((await okPin.json()).item.noticeDisplay, "show");

        const editorSaveWithoutField = await fetch(
          `${baseUrl}/api/admin/content/news/dibyakanti-oram`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: editorCookie,
            },
            body: JSON.stringify({
              title: "Sambalpur's Dibyakanti Oram Shines",
              date: "2024-08-01",
              summary: "Updated by editor without wiping notice pin.",
            }),
          },
        );
        assert.equal(editorSaveWithoutField.status, 200);
        assert.equal((await editorSaveWithoutField.json()).item.noticeDisplay, "show");

        const invalidSection = await fetch(`${baseUrl}/api/admin/content/dojos/burla-dojo/notice`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: noticeCookie,
          },
          body: JSON.stringify({ noticeDisplay: "show" }),
        });
        assert.equal(invalidSection.status, 400);

        const publicNews = await (await fetch(`${baseUrl}/api/content/news`)).json();
        const pinnedPublic = publicNews.items.find((n) => n.id === "dibyakanti-oram");
        assert.equal(pinnedPublic?.noticeDisplay, "show");
      }),
  );
});
