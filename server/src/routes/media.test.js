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

test("Gallery video permissions and Cloudinary upload bounds cannot be bypassed on create, edit, or signing", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const secret = "gallery-video-sec-test";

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
        const photoEditorRole = await createRoleRecord({
          name: "Photo Album Editor",
          description: "Images and album edits only, no video upload permission",
          permissions: ["gallery.view", "gallery.upload_images", "gallery.edit"],
        });
        assert.equal(photoEditorRole.ok, true);

        const videoRole = await createRoleRecord({
          name: "Video Producer",
          description: "Video uploads",
          permissions: ["gallery.view", "gallery.upload_videos"],
        });
        assert.equal(videoRole.ok, true);

        const photoEditor = await createAdminAccount({
          name: "Photo Editor",
          email: "photo-editor@test.org",
          roleId: photoEditorRole.role.id,
          isActive: true,
          passwordHash: hashPassword("PhotoEdit#2026"),
        });
        const videoUser = await createAdminAccount({
          name: "Video User",
          email: "video-user@test.org",
          roleId: videoRole.role.id,
          isActive: true,
          passwordHash: hashPassword("VideoUser#2026"),
        });
        assert.equal(photoEditor.ok, true);
        assert.equal(videoUser.ok, true);

        const photoCookie = formatSessionCookie(
          createSessionToken(
            { id: photoEditor.admin.id, email: photoEditor.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];
        const videoCookie = formatSessionCookie(
          createSessionToken(
            { id: videoUser.admin.id, email: videoUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        // 1) gallery.edit alone cannot sign a video upload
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

        // 2) Server-side upload size/type limit enforcement on signing
        const oversizedImage = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: photoCookie,
          },
          body: JSON.stringify({
            section: "gallery",
            resourceType: "image",
            fileSize: 20 * 1024 * 1024,
            fileName: "big.jpg",
          }),
        });
        assert.equal(oversizedImage.status, 400);

        // 3) Role with only gallery.upload_images gets 403 when saving a photos album containing a video item
        const sneakVideoItem = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: photoCookie,
          },
          body: JSON.stringify({
            title: "Disguised Photo Album",
            date: "2026-12-22",
            type: "photos",
            summary: "Tries to embed a video without permission",
            media: [
              {
                src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/clip.mp4",
                kind: "video",
              },
            ],
          }),
        });
        assert.equal(sneakVideoItem.status, 403);

        // 4) Valid photo album succeeds, then editing it to switch to videos gets 403 without gallery.upload_videos
        const createdPhotoRes = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: photoCookie,
          },
          body: JSON.stringify({
            title: "Real Photo Album",
            date: "2026-12-22",
            type: "photos",
            summary: "Photo album",
            image: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/image/upload/v1/pic.webp",
              kind: "photo",
            },
          }),
        });
        assert.equal(createdPhotoRes.status, 201);
        const createdAlbumId = (await createdPhotoRes.json()).item.id;

        const editSwitchToVideo = await fetch(
          `${baseUrl}/api/admin/content/gallery/${createdAlbumId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: photoCookie,
            },
            body: JSON.stringify({
              title: "Switched Video Album",
              date: "2026-12-22",
              type: "videos",
              summary: "Attempt switch on edit",
              media: [
                {
                  src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/clip.mp4",
                  kind: "video",
                },
              ],
            }),
          },
        );
        assert.equal(editSwitchToVideo.status, 403);

        // 5) Video signature gets separate folder + allowed_formats, and arbitrary non-Cloudinary / mismatched URLs are rejected
        const videoSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: videoCookie,
          },
          body: JSON.stringify({
            section: "gallery",
            resourceType: "video",
            fileSize: 5 * 1024 * 1024,
            fileName: "match.mp4",
          }),
        });
        assert.equal(videoSign.status, 200);
        const signedVideo = await videoSign.json();
        assert.equal(signedVideo.folder, "wushu-sambalpur/gallery/videos");
        assert.equal(signedVideo.allowedFormats, "mp4,webm,mov");

        const wrongHostVideo = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: videoCookie,
          },
          body: JSON.stringify({
            title: "External Video",
            date: "2026-12-22",
            type: "videos",
            summary: "Non-Cloudinary host should reject",
            media: [{ src: "https://evil.example.com/clip.mp4", kind: "video" }],
          }),
        });
        assert.equal(wrongHostVideo.status, 400);

        const validVideoAlbum = await fetch(`${baseUrl}/api/admin/content/gallery`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: videoCookie,
          },
          body: JSON.stringify({
            title: "Authorized Cloudinary Video",
            date: "2026-12-22",
            type: "videos",
            summary: "Valid video",
            image: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/match.jpg",
              kind: "photo",
            },
            media: [
              {
                src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/match.mp4",
                kind: "video",
              },
            ],
          }),
        });
        assert.equal(validVideoAlbum.status, 201);
      }),
  );
});
