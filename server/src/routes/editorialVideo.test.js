import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import { createAdminAccount, createRoleRecord } from "../services/rbac/rbacStore.js";
import { createSessionToken, formatSessionCookie } from "../auth/tokens.js";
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

test("News and events editors can sign Cloudinary video uploads and save optional video clips", async () => {
  clearAuthRateLimitForTests();
  const secret = "news-events-video-test";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
      CLOUDINARY_CLOUD_NAME: "wushu-sambalpur-cloud",
      CLOUDINARY_API_KEY: "key_123",
      CLOUDINARY_API_SECRET: "secret_123",
      CLOUDINARY_UPLOAD_FOLDER: "wushu-sambalpur",
    },
    () =>
      withServer(async (baseUrl) => {
        const editorialRole = await createRoleRecord({
          name: "News & Events Editor",
          description: "Manage news and events without gallery permissions",
          permissions: [
            "news.view",
            "news.create",
            "news.edit",
            "events.view",
            "events.create",
            "events.edit",
          ],
        });
        assert.equal(editorialRole.ok, true);

        const editor = await createAdminAccount({
          name: "Dispatch Editor",
          email: "dispatch-editor@test.org",
          roleId: editorialRole.role.id,
          isActive: true,
          passwordHash: hashPassword("Dispatch#2026"),
        });
        assert.equal(editor.ok, true);

        const editorCookie = formatSessionCookie(
          createSessionToken(
            { id: editor.admin.id, email: editor.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        // 1) News editor still cannot sign gallery video uploads without gallery.upload_videos
        const deniedGallerySign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({ section: "gallery", resourceType: "video" }),
        });
        assert.equal(deniedGallerySign.status, 403);

        // 2) News editor CAN sign video upload for news & events sections
        const newsVideoSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            section: "news",
            resourceType: "video",
            fileSize: 8 * 1024 * 1024,
            fileName: "highlights.mp4",
          }),
        });
        assert.equal(newsVideoSign.status, 200);
        const signedNews = await newsVideoSign.json();
        assert.equal(signedNews.folder, "wushu-sambalpur/news/videos");

        const eventsVideoSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            section: "events",
            resourceType: "video",
            fileSize: 10 * 1024 * 1024,
            fileName: "camp-recap.webm",
          }),
        });
        assert.equal(eventsVideoSign.status, 200);
        const signedEvents = await eventsVideoSign.json();
        assert.equal(signedEvents.folder, "wushu-sambalpur/events/videos");

        // 3) Reject non-Cloudinary video URLs on news/events save
        const badNewsVideo = await fetch(`${baseUrl}/api/admin/content/news`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "External Video Attempt",
            date: "2026-12-28",
            summary: "Should fail validation.",
            video: { src: "https://evil.example.com/clip.mp4", kind: "video" },
          }),
        });
        assert.equal(badNewsVideo.status, 400);

        // 4) Accept Cloudinary video + auto-derived poster thumbnail on news and events
        const savedNews = await fetch(`${baseUrl}/api/admin/content/news`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "District Sparring Highlights",
            date: "2026-12-28",
            summary: "Match footage and athlete interviews.",
            image: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/highlights.jpg",
              kind: "photo",
            },
            video: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/highlights.mp4",
              kind: "video",
            },
          }),
        });
        assert.equal(savedNews.status, 201);
        const createdNews = (await savedNews.json()).item;
        assert.equal(
          createdNews.video.src,
          "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/highlights.mp4",
        );

        const savedEvent = await fetch(`${baseUrl}/api/admin/content/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "Winter Coaching Camp",
            category: "Camps",
            startDate: "2027-01-12",
            venue: "Sambalpur Indoor Hall",
            summary: "Camp training teaser.",
            video: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/camp.webm",
              kind: "video",
            },
          }),
        });
        assert.equal(savedEvent.status, 201);
        const createdEvent = (await savedEvent.json()).item;
        assert.equal(createdEvent.video.kind, "video");
      }),
  );
});

test("Gallery albums support mixed photos and videos without requiring a type selector", async () => {
  clearAuthRateLimitForTests();
  const secret = "gallery-mixed-media-test";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
      CLOUDINARY_CLOUD_NAME: "wushu-sambalpur-cloud",
      CLOUDINARY_API_KEY: "key_123",
      CLOUDINARY_API_SECRET: "secret_123",
      CLOUDINARY_UPLOAD_FOLDER: "wushu-sambalpur",
    },
    () =>
      withServer(async (baseUrl) => {
        const galleryRole = await createRoleRecord({
          name: "Full Gallery Producer",
          description: "Upload photos and videos",
          permissions: ["gallery.view", "gallery.upload_images", "gallery.upload_videos"],
        });
        const producer = await createAdminAccount({
          name: "Gallery Producer",
          email: "gallery-producer@test.org",
          roleId: galleryRole.role.id,
          isActive: true,
          passwordHash: hashPassword("Gallery#2026"),
        });
        assert.equal(producer.ok, true);

        const cookie = formatSessionCookie(
          createSessionToken(
            { id: producer.admin.id, email: producer.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        const mixedRes = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "District Meet Photo & Video Album",
            date: "2026-12-28",
            summary: "Includes both arena photos and match highlight video.",
            media: [
              {
                src: "https://res.cloudinary.com/wushu-sambalpur-cloud/image/upload/v1/arena.webp",
                kind: "photo",
              },
              {
                src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/bout.mp4",
                kind: "video",
              },
            ],
          }),
        });
        assert.equal(mixedRes.status, 201);
        const mixedItem = (await mixedRes.json()).item;
        assert.equal(mixedItem.media.length, 2);
        assert.equal(mixedItem.media[0].kind, "photo");
        assert.equal(mixedItem.media[1].kind, "video");

        const videoOnlyRes = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "Video Only Album",
            date: "2026-12-28",
            summary: "Video upload without picking a type dropdown.",
            image: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/bout.jpg",
              kind: "photo",
            },
            media: [
              {
                src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/bout.mp4",
                kind: "video",
              },
            ],
          }),
        });
        assert.equal(videoOnlyRes.status, 201);
        const videoOnlyItem = (await videoOnlyRes.json()).item;
        assert.equal(videoOnlyItem.type, "videos");
      }),
  );
});
