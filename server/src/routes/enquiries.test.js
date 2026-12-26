import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import {
  createAdminAccount,
  createRoleRecord,
  resetRbacMemoryForTests,
} from "../auth/rbacStore.js";
import { clearEnquiryRateLimitForTests } from "./enquiries.js";
import { resetEnquiriesForTests } from "../content/enquiryStore.js";
import { registerMongoTestHooks } from "../test/mongoTestServer.js";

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

test("POST /api/enquiries delivers alerts only to admins with enquiries.manage and not IT Super Admin", async () => {
  resetRbacMemoryForTests();
  resetEnquiriesForTests();
  clearEnquiryRateLimitForTests();

  const sentEmails = [];
  const originalFetch = globalThis.fetch;

  await withEnv(
    {
      SUPER_ADMIN_NAME: "IT Platform Admin",
      SUPER_ADMIN_EMAIL: "it-super@sambalpurwushu.org",
      SUPER_ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      ADMIN_NAME: "District Administrator",
      ADMIN_EMAIL: "district@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("DistrictPass#2026"),
      ADMIN_ROLE: "district_admin",
      RESEND_API_KEY: "re_test_enq",
      RESEND_FROM: "Sambalpur Wushu <no-reply@sambalpurwushu.org>",
      AUTH_SECRET: "enquiries-routing-test-secret",
    },
    async () => {
      const enqRole = await createRoleRecord({
        name: "Enquiry Desk",
        description: "Handles visitor enquiries",
        permissions: ["dashboard.view", "enquiries.view", "enquiries.manage"],
      });
      const newsOnlyRole = await createRoleRecord({
        name: "News Only",
        description: "No enquiry rights",
        permissions: ["dashboard.view", "news.view", "news.edit"],
      });
      assert.equal(enqRole.ok, true);
      assert.equal(newsOnlyRole.ok, true);

      await createAdminAccount({
        name: "Enquiry Coordinator",
        email: "desk@sambalpurwushu.org",
        roleId: enqRole.role.id,
        isActive: true,
        passwordHash: hashPassword("DeskPass#2026"),
      });
      await createAdminAccount({
        name: "News Writer",
        email: "news@sambalpurwushu.org",
        roleId: newsOnlyRole.role.id,
        isActive: true,
        passwordHash: hashPassword("NewsPass#2026"),
      });

      globalThis.fetch = async (url, init) => {
        if (String(url).startsWith("https://api.resend.com/emails")) {
          sentEmails.push(JSON.parse(String(init?.body || "{}")));
          return new Response(JSON.stringify({ id: "enq-mail-ok" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return originalFetch(url, init);
      };

      try {
        await withServer(async (baseUrl) => {
          const res = await fetch(`${baseUrl}/api/enquiries`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              senderName: "Rohan Das",
              phone: "+91 90001 23456",
              email: "rohan@example.com",
              topic: "General Enquiry",
              message: "Requesting Sanda class admission timings in Sambalpur.",
              consentAccepted: true,
            }),
          });
          assert.equal(res.status, 201);
          assert.equal(sentEmails.length, 1);
          const toList = Array.isArray(sentEmails[0].to) ? sentEmails[0].to : [sentEmails[0].to];
          assert.ok(toList.includes("district@sambalpurwushu.org"));
          assert.ok(toList.includes("desk@sambalpurwushu.org"));
          assert.equal(toList.includes("it-super@sambalpurwushu.org"), false);
          assert.equal(toList.includes("news@sambalpurwushu.org"), false);
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    },
  );
});
