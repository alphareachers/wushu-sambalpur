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

test("Writers without publish permissions save news and events as hidden drafts until published", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const secret = "draft-publish-test-secret";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
    },
    () =>
      withServer(async (baseUrl) => {
        const writerRole = await createRoleRecord({
          name: "Content Writer",
          description: "Create news and events as drafts only",
          permissions: ["news.view", "news.create", "events.view", "events.create"],
        });
        const publisherRole = await createRoleRecord({
          name: "Publisher",
          description: "Publish news and events",
          permissions: ["news.view", "news.publish", "events.view", "events.publish"],
        });
        assert.equal(writerRole.ok, true);
        assert.equal(publisherRole.ok, true);

        const writerUser = await createAdminAccount({
          name: "Writer",
          email: "writer@test.org",
          roleId: writerRole.role.id,
          isActive: true,
          passwordHash: hashPassword("WriterPass#2026"),
        });
        const publisherUser = await createAdminAccount({
          name: "Publisher",
          email: "publisher@test.org",
          roleId: publisherRole.role.id,
          isActive: true,
          passwordHash: hashPassword("PubPass#2026"),
        });
        assert.equal(writerUser.ok, true);
        assert.equal(publisherUser.ok, true);

        const writerCookie = formatSessionCookie(
          createSessionToken(
            { id: writerUser.admin.id, email: writerUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];
        const pubCookie = formatSessionCookie(
          createSessionToken(
            { id: publisherUser.admin.id, email: publisherUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        // 1) Writer creates news -> saved hidden as draft & absent from public GET
        const draftNewsRes = await fetch(`${baseUrl}/api/admin/content/news`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: writerCookie,
          },
          body: JSON.stringify({
            title: "Draft News Dispatch",
            date: "2026-12-23",
            summary: "Should stay hidden until published.",
          }),
        });
        assert.equal(draftNewsRes.status, 201);
        const draftNewsBody = await draftNewsRes.json();
        assert.equal(draftNewsBody.savedAsDraft, true);
        assert.equal(draftNewsBody.item.hidden, true);
        assert.equal(draftNewsBody.item.isDraft, true);
        assert.match(draftNewsBody.message, /Saved as draft/);

        const publicNewsBefore = await (await fetch(`${baseUrl}/api/content/news`)).json();
        assert.equal(
          publicNewsBefore.items.some((n) => n.id === draftNewsBody.item.id),
          false,
        );

        // Writer cannot publish it themselves
        const writerSelfPublish = await fetch(
          `${baseUrl}/api/admin/content/news/${draftNewsBody.item.id}/visibility`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: writerCookie,
            },
            body: JSON.stringify({ hidden: false }),
          },
        );
        assert.equal(writerSelfPublish.status, 403);

        // Publisher approves and publishes -> clears isDraft & appears in public GET
        const publishNewsRes = await fetch(
          `${baseUrl}/api/admin/content/news/${draftNewsBody.item.id}/visibility`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: pubCookie,
            },
            body: JSON.stringify({ hidden: false }),
          },
        );
        assert.equal(publishNewsRes.status, 200);
        const publishedNews = (await publishNewsRes.json()).item;
        assert.equal(publishedNews.hidden, false);
        assert.equal(publishedNews.isDraft, undefined);

        const publicNewsAfter = await (await fetch(`${baseUrl}/api/content/news`)).json();
        assert.ok(publicNewsAfter.items.some((n) => n.id === draftNewsBody.item.id));

        // 2) Same behavior for Events
        const draftEventRes = await fetch(`${baseUrl}/api/admin/content/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: writerCookie,
          },
          body: JSON.stringify({
            title: "Draft District Trial",
            startDate: "2027-02-01",
            venue: "Sambalpur Indoor Hall",
            summary: "Should stay draft until published.",
          }),
        });
        assert.equal(draftEventRes.status, 201);
        const draftEventBody = await draftEventRes.json();
        assert.equal(draftEventBody.savedAsDraft, true);
        assert.equal(draftEventBody.item.hidden, true);
        const publicEventsBefore = await (await fetch(`${baseUrl}/api/content/events`)).json();
        assert.equal(
          publicEventsBefore.items.some((e) => e.id === draftEventBody.item.id),
          false,
        );
      }),
  );
});
