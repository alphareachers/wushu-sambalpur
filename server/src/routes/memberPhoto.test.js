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

test("Members editors can sign Cloudinary photo uploads and attach or remove member portraits", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const secret = "member-photo-sec-test";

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
        const viewerRole = await createRoleRecord({
          name: "Member Viewer",
          permissions: ["members.view"],
        });
        const editorRole = await createRoleRecord({
          name: "Member Editor",
          permissions: ["members.view", "members.create", "members.edit"],
        });
        const viewer = await createAdminAccount({
          name: "Viewer",
          email: "member-viewer@test.org",
          roleId: viewerRole.role.id,
          isActive: true,
          passwordHash: hashPassword("ViewPass#2026"),
        });
        const editor = await createAdminAccount({
          name: "Editor",
          email: "member-editor@test.org",
          roleId: editorRole.role.id,
          isActive: true,
          passwordHash: hashPassword("EditPass#2026"),
        });

        const viewerCookie = formatSessionCookie(
          createSessionToken(
            { id: viewer.admin.id, email: viewer.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];
        const editorCookie = formatSessionCookie(
          createSessionToken(
            { id: editor.admin.id, email: editor.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        const deniedSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: viewerCookie,
          },
          body: JSON.stringify({ section: "members", resourceType: "image" }),
        });
        assert.equal(deniedSign.status, 403);

        const okSign = await fetch(`${baseUrl}/api/admin/media/sign`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            section: "members",
            resourceType: "image",
            fileSize: 200 * 1024,
            fileName: "president.jpg",
          }),
        });
        assert.equal(okSign.status, 200);
        const signed = await okSign.json();
        assert.equal(signed.folder, "wushu-sambalpur/members");

        const badPhoto = await fetch(`${baseUrl}/api/admin/content/members`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "Coach Test",
            designation: "Advisor",
            bio: "Technical advisor.",
            image: {
              src: "https://res.cloudinary.com/wushu-sambalpur-cloud/video/upload/v1/clip.mp4",
              kind: "video",
            },
          }),
        });
        assert.equal(badPhoto.status, 400);

        const photoUrl =
          "https://res.cloudinary.com/wushu-sambalpur-cloud/image/upload/v1/president.webp";
        const created = await fetch(`${baseUrl}/api/admin/content/members`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "Shri Example Official",
            designation: "Coordinator",
            bio: "Coordinates district selection camps.",
            image: { src: photoUrl, alt: "Official portrait", kind: "photo" },
          }),
        });
        assert.equal(created.status, 201);
        const createdItem = (await created.json()).item;
        assert.equal(createdItem.image?.src, photoUrl);

        const publicMembers = await (await fetch(`${baseUrl}/api/content/members`)).json();
        const found = publicMembers.items.find((m) => m.id === createdItem.id);
        assert.equal(found?.image?.src, photoUrl);

        const cleared = await fetch(`${baseUrl}/api/admin/content/members/${createdItem.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: editorCookie,
          },
          body: JSON.stringify({
            title: "Shri Example Official",
            designation: "Coordinator",
            bio: "Coordinates district selection camps.",
          }),
        });
        assert.equal(cleared.status, 200);
        assert.equal((await cleared.json()).item.image, undefined);
      }),
  );
});
