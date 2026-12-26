import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import { resetRbacMemoryForTests } from "../auth/rbacStore.js";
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

test("Website settings API validates contact email/phone and serves live contact & ticker settings", async () => {
  resetSiteSettingsMemoryForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const samplePass = "SettingsCheck#2026";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "settings-validation-secret",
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

        const badEmail = await fetch(`${baseUrl}/api/admin/settings`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({ contactEmail: "not-an-email" }),
        });
        assert.equal(badEmail.status, 400);

        const badPhone = await fetch(`${baseUrl}/api/admin/settings`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({ contactPhone: "abc-12" }),
        });
        assert.equal(badPhone.status, 400);

        const validSave = await fetch(`${baseUrl}/api/admin/settings`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            tickerEnabled: false,
            tickerLabel: "Notices",
            contactEmail: "office@sambalpurwushu.org",
            contactPhone: "+91 98610 12345",
            officeAddress: "Sports Complex, Sambalpur",
          }),
        });
        assert.equal(validSave.status, 200);

        const pubRes = await (await fetch(`${baseUrl}/api/content/settings`)).json();
        assert.equal(pubRes.settings.tickerEnabled, false);
        assert.equal(pubRes.settings.tickerLabel, "Notices");
        assert.equal(pubRes.settings.contactEmail, "office@sambalpurwushu.org");
        assert.equal(pubRes.settings.contactPhone, "+91 98610 12345");
        assert.equal(pubRes.settings.officeAddress, "Sports Complex, Sambalpur");
      }),
  );
});

test("Event status is computed dynamically from endDate or startDate at read time", async () => {
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  clearAuthRateLimitForTests();
  const samplePass = "EventsStatus#2026";

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayIso = yesterday.toISOString().slice(0, 10);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekIso = nextWeek.toISOString().slice(0, 10);

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "dynamic-event-status-secret",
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
        const cookie = login.headers.get("set-cookie").split(";")[0];

        const pastCreate = await fetch(`${baseUrl}/api/admin/content/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "Ended Yesterday Event",
            startDate: yesterdayIso,
            endDate: yesterdayIso,
            venue: "Sambalpur Hall",
            summary: "Should compute as past dynamically.",
            status: "upcoming",
          }),
        });
        assert.equal(pastCreate.status, 201);
        const pastItem = (await pastCreate.json()).item;
        assert.equal(pastItem.status, "past");

        const futureCreate = await fetch(`${baseUrl}/api/admin/content/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: cookie,
          },
          body: JSON.stringify({
            title: "Future Selection Event",
            startDate: nextWeekIso,
            venue: "Sambalpur Hall",
            summary: "Should compute as upcoming dynamically.",
          }),
        });
        assert.equal(futureCreate.status, 201);
        const futureItem = (await futureCreate.json()).item;
        assert.equal(futureItem.status, "upcoming");

        const pubEvents = await (await fetch(`${baseUrl}/api/content/events`)).json();
        const foundPast = pubEvents.items.find((e) => e.id === pastItem.id);
        const foundFuture = pubEvents.items.find((e) => e.id === futureItem.id);
        assert.equal(foundPast?.status, "past");
        assert.equal(foundFuture?.status, "upcoming");
      }),
  );
});
