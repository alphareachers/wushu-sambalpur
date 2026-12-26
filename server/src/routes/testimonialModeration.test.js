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
import { clearTestimonialRateLimitForTests } from "./content.js";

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

test("visitor testimonials enter a pending queue and admins cannot create or edit testimonial copy", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  clearTestimonialRateLimitForTests();

  const secret = "testimonial-moderation-secret";
  await withEnv(
    {
      ADMIN_EMAIL: "super@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
    },
    () =>
      withServer(async (baseUrl) => {
        const modRole = await createRoleRecord({
          name: "Testimonial Moderator",
          permissions: ["testimonials.view", "testimonials.manage"],
        });
        const modUser = await createAdminAccount({
          name: "Moderator",
          email: "mod@sambalpurwushu.org",
          roleId: modRole.role.id,
          isActive: true,
          passwordHash: hashPassword("ModPass#2026"),
        });
        const viewerRole = await createRoleRecord({
          name: "Read Only",
          permissions: ["testimonials.view"],
        });
        const viewerUser = await createAdminAccount({
          name: "Reader",
          email: "reader@sambalpurwushu.org",
          roleId: viewerRole.role.id,
          isActive: true,
          passwordHash: hashPassword("ReadPass#2026"),
        });

        const modCookie = formatSessionCookie(
          createSessionToken(
            { id: modUser.admin.id, email: modUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];
        const viewerCookie = formatSessionCookie(
          createSessionToken(
            { id: viewerUser.admin.id, email: viewerUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        // 1) Visitor submission validates consent & fields
        const noConsent = await fetch(`${baseUrl}/api/content/testimonials`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: "Ananya Nayak",
            role: "Athlete, Burla Dojo",
            tag: "Athlete",
            quote: "Focused coaches helped me win my first state silver medal.",
            consentAccepted: false,
          }),
        });
        assert.equal(noConsent.status, 400);

        // 2) Valid visitor submission stays hidden until admin approval
        const submitOk = await fetch(`${baseUrl}/api/content/testimonials`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            author: "Ananya Nayak",
            role: "Athlete, Burla Dojo",
            tag: "Athlete",
            quote: "Focused coaches helped me win my first state silver medal.",
            consentAccepted: true,
          }),
        });
        assert.equal(submitOk.status, 201);
        const submitBody = await submitOk.json();
        assert.equal(submitBody.ok, true);
        const pendingId = submitBody.id;

        const publicBeforeApproval = await (
          await fetch(`${baseUrl}/api/content/testimonials`)
        ).json();
        assert.equal(
          publicBeforeApproval.items.some((t) => t.id === pendingId),
          false,
        );

        const adminQueue = await (
          await fetch(`${baseUrl}/api/admin/content/testimonials`, {
            headers: { Cookie: modCookie },
          })
        ).json();
        const queuedItem = adminQueue.items.find((t) => t.id === pendingId);
        assert.ok(queuedItem);
        assert.equal(queuedItem.hidden, true);
        assert.equal(queuedItem.submissionStatus, "pending");

        // 3) Admins cannot create or alter visitor testimonial text directly (403)
        const adminCreateBlocked = await fetch(`${baseUrl}/api/admin/content/testimonials`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: modCookie,
          },
          body: JSON.stringify({
            author: "Fake Author",
            role: "Official",
            tag: "Athlete",
            quote: "Fabricated testimonial that admins should not inject.",
          }),
        });
        assert.equal(adminCreateBlocked.status, 403);

        const adminEditBlocked = await fetch(
          `${baseUrl}/api/admin/content/testimonials/${pendingId}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: modCookie,
            },
            body: JSON.stringify({
              author: "Ananya Nayak",
              role: "Athlete, Burla Dojo",
              tag: "Athlete",
              quote: "Modified words that the visitor never wrote.",
            }),
          },
        );
        assert.equal(adminEditBlocked.status, 403);

        // 4) Reader without testimonials.manage cannot approve or delete
        const readerApproveDenied = await fetch(
          `${baseUrl}/api/admin/content/testimonials/${pendingId}/visibility`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: viewerCookie,
            },
            body: JSON.stringify({ hidden: false }),
          },
        );
        assert.equal(readerApproveDenied.status, 403);

        // 5) Moderator approves & publishes -> visitor's original text appears publicly
        const approveOk = await fetch(
          `${baseUrl}/api/admin/content/testimonials/${pendingId}/visibility`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: modCookie,
            },
            body: JSON.stringify({ hidden: false }),
          },
        );
        assert.equal(approveOk.status, 200);

        const publicAfterApproval = await (
          await fetch(`${baseUrl}/api/content/testimonials`)
        ).json();
        const publishedItem = publicAfterApproval.items.find((t) => t.id === pendingId);
        assert.ok(publishedItem);
        assert.equal(
          publishedItem.quote,
          "Focused coaches helped me win my first state silver medal.",
        );

        // 6) Moderator can hide or delete a submission
        const deleted = await fetch(`${baseUrl}/api/admin/content/testimonials/${pendingId}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: modCookie },
        });
        assert.equal(deleted.status, 200);
      }),
  );
});
