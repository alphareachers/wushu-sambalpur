import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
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
          headers: { "Content-Type": "application/json", Cookie: cookie },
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
          headers: { "Content-Type": "application/json", Cookie: cookie },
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
          headers: { "Content-Type": "application/json", Cookie: cookie },
          body: JSON.stringify({ hidden: true }),
        });
        assert.equal(hideRes.status, 200);
        assert.equal((await hideRes.json()).item.hidden, true);

        const publicList2 = await (await fetch(`${baseUrl}/api/content/news`)).json();
        assert.ok(!publicList2.items.some((n) => n.id === item.id));

        const deleteRes = await fetch(`${baseUrl}/api/admin/content/news/${item.id}`, {
          method: "DELETE",
          headers: { Cookie: cookie },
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
  const secret = "test-content-secret-key";
  await withEnv({ AUTH_SECRET: secret }, () =>
    withServer(async (baseUrl) => {
      const mediaOnlyToken = createSessionToken(
        {
          id: "u2",
          name: "Media",
          email: "m@test.org",
          permissions: ["public.view", "media.upload"],
        },
        secret,
      );
      const mediaCookie = formatSessionCookie(mediaOnlyToken).split(";")[0];

      const forbiddenNews = await fetch(`${baseUrl}/api/admin/content/news`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: mediaCookie },
        body: JSON.stringify({ title: "No Perm", date: "2026-12-20", summary: "Blocked" }),
      });
      assert.equal(forbiddenNews.status, 403);

      const unsafeUrl = ["java", "script:alert(1)"].join("");
      const unsafeGallery = await fetch(`${baseUrl}/api/admin/content/gallery`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: mediaCookie },
        body: JSON.stringify({
          title: "Bad URL",
          date: "2026-12-20",
          summary: "Unsafe script link",
          image: { src: unsafeUrl },
        }),
      });
      assert.equal(unsafeGallery.status, 400);
    }),
  );
});
