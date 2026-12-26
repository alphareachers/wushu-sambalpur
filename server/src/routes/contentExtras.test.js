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
import { resetSiteSettingsMemoryForTests } from "../content/siteSettingsStore.js";
import { resetMemoryStoreForTests } from "../content/store.js";
import { registerMongoTestHooks } from "../test/mongoTestServer.js";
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

test("notice display controls enforce notices.manage and preserve pinned notices and enquiry notes on partial updates", async () => {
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
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "super@test.org", password: "SuperPass#2026" }),
        });
        assert.equal(loginRes.status, 200);
        const superLogin = (loginRes.headers.get("set-cookie") || "").split(";")[0];

        const editorRole = await createRoleRecord({
          name: "Plain Editor",
          permissions: ["news.view", "news.edit", "events.view", "events.edit"],
        });
        const editorUser = await createAdminAccount({
          name: "Plain Editor",
          email: "editor-no-notice@test.org",
          roleId: editorRole.role.id,
          isActive: true,
          passwordHash: hashPassword("EditorPass#2026"),
        });

        const noticeRole = await createRoleRecord({
          name: "Notice Coordinator",
          permissions: ["news.view", "news.edit", "events.view", "notices.manage"],
        });
        const noticeUser = await createAdminAccount({
          name: "Notice Coordinator",
          email: "notice-mgr@test.org",
          roleId: noticeRole.role.id,
          isActive: true,
          passwordHash: hashPassword("NoticePass#2026"),
        });

        const editorCookie = formatSessionCookie(
          createSessionToken(
            { id: editorUser.admin.id, email: editorUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];
        const noticeCookie = formatSessionCookie(
          createSessionToken(
            { id: noticeUser.admin.id, email: noticeUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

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

        const editorSave = await fetch(`${baseUrl}/api/admin/content/news/dibyakanti-oram`, {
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
        });
        assert.equal(editorSave.status, 200);
        assert.equal((await editorSave.json()).item.noticeDisplay, "show");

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

        const createdEnq = await (
          await fetch(`${baseUrl}/api/enquiries`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              senderName: "Parent Contact",
              phone: "+91 9861012345",
              topic: "Admissions",
              message: "Requesting evening Sanda class schedule details.",
              consentAccepted: true,
            }),
          })
        ).json();
        await fetch(`${baseUrl}/api/admin/enquiries/${createdEnq.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superLogin,
          },
          body: JSON.stringify({ status: "in_review", notes: "Keep this triage note." }),
        });
        const statusOnlyUpdate = await (
          await fetch(`${baseUrl}/api/admin/enquiries/${createdEnq.id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superLogin,
            },
            body: JSON.stringify({ status: "resolved" }),
          })
        ).json();
        assert.equal(statusOnlyUpdate.item.status, "resolved");
        assert.equal(statusOnlyUpdate.item.notes, "Keep this triage note.");
      }),
  );
});
