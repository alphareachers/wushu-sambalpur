import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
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

test("POST /api/auth/login returns 503 without leaking env key names when auth is unconfigured", async () => {
  clearAuthRateLimitForTests();
  await withEnv(
    { ADMIN_EMAIL: undefined, ADMIN_PASSWORD_HASH: undefined, AUTH_SECRET: undefined },
    () =>
      withServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@example.com",
            password: "some-password",
          }),
        });
        assert.equal(res.status, 503);
        const body = await res.json();
        assert.equal(body.error.includes(".env"), false);
        assert.equal(body.error.includes("AUTH_SECRET"), false);
        assert.equal(body.error.includes("ADMIN_PASSWORD_HASH"), false);
      }),
  );
});

test("POST /api/auth/login verifies single-login session, ignores legacy flags, and GET /api/auth/roles is removed", async () => {
  clearAuthRateLimitForTests();
  const samplePass = "WushuTestPass#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_NAME: "Test District Admin",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-session-secret-key",
    },
    () =>
      withServer(async (baseUrl) => {
        const rolesEnumRes = await fetch(`${baseUrl}/api/auth/roles`);
        assert.equal(rolesEnumRes.status, 404);

        const wrongPass = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@sambalpurwushu.org",
            password: "wrong-password",
          }),
        });
        assert.equal(wrongPass.status, 401);

        const unauthOverview = await fetch(`${baseUrl}/api/admin/overview`);
        assert.equal(unauthOverview.status, 401);

        const okLogin = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "editor",
            email: "admin@sambalpurwushu.org",
            password: samplePass,
            rememberMe: true,
          }),
        });
        assert.equal(okLogin.status, 200);
        const setCookie = okLogin.headers.get("set-cookie") || "";
        assert.equal(setCookie.includes("Max-Age=604800"), false);
        const cookie = setCookie.split(";")[0];
        assert.ok(cookie?.includes("wushu_session="));

        const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
        assert.equal(meRes.status, 200);
        const meBody = await meRes.json();
        assert.equal(meBody.authenticated, true);
        assert.ok(meBody.user.permissions.includes("audit.view"));

        const overviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
          headers: { Cookie: cookie },
        });
        assert.equal(overviewRes.status, 200);
        const overview = await overviewRes.json();
        assert.equal(overview.userEmail, "admin@sambalpurwushu.org");
        assert.ok(overview.permissionCount > 0);
        assert.equal(typeof overview.medalStats?.total, "number");
        assert.equal(typeof overview.enquiryStats?.total, "number");
        assert.equal(overview.activityTrend?.length, 7);
      }),
  );
});

test("POST /api/auth/login enforces brute-force rate limiting", async () => {
  clearAuthRateLimitForTests();
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("CorrectPass#2026"),
      AUTH_SECRET: "test-session-secret-key",
    },
    () =>
      withServer(async (baseUrl) => {
        for (let i = 0; i < 5; i += 1) {
          const r = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: "admin@sambalpurwushu.org",
              password: "bad",
            }),
          });
          assert.equal(r.status, 401);
        }
        const blocked = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@sambalpurwushu.org",
            password: "CorrectPass#2026",
          }),
        });
        assert.equal(blocked.status, 429);
      }),
  );
});

test("POST /api/auth/login ignores spoofed X-Forwarded-For headers when TRUST_PROXY is unset", async () => {
  clearAuthRateLimitForTests();
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("CorrectPass#2026"),
      AUTH_SECRET: "test-session-secret-key",
      TRUST_PROXY: "",
    },
    () =>
      withServer(async (baseUrl) => {
        for (let i = 1; i <= 5; i += 1) {
          const r = await fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Forwarded-For": `203.0.113.${i}`,
            },
            body: JSON.stringify({
              email: "admin@sambalpurwushu.org",
              password: "bad",
            }),
          });
          assert.equal(r.status, 401);
        }
        const sixthBlocked = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Forwarded-For": "203.0.113.99",
          },
          body: JSON.stringify({
            email: "admin@sambalpurwushu.org",
            password: "CorrectPass#2026",
          }),
        });
        assert.equal(sixthBlocked.status, 429);
      }),
  );
});

test("POST /api/auth/logout enforces CSRF and revokes reused session cookies server-side", async () => {
  clearAuthRateLimitForTests();
  const samplePass = "WushuTestPass#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-session-revoke-secret",
      CLIENT_URL: "http://localhost:5174",
    },
    () =>
      withServer(async (baseUrl) => {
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

        const csrfMissingLogout = await fetch(`${baseUrl}/api/auth/logout`, {
          method: "POST",
          headers: { Cookie: cookie },
        });
        assert.equal(csrfMissingLogout.status, 403);

        const badOriginLogout = await fetch(`${baseUrl}/api/auth/logout`, {
          method: "POST",
          headers: {
            Cookie: cookie,
            Origin: "https://evil.example",
            "X-Requested-With": "fetch",
          },
        });
        assert.equal(badOriginLogout.status, 403);

        const okLogout = await fetch(`${baseUrl}/api/auth/logout`, {
          method: "POST",
          headers: {
            Cookie: cookie,
            Origin: "http://localhost:5174",
            "X-Requested-With": "fetch",
          },
        });
        assert.equal(okLogout.status, 200);

        const reusedMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: cookie },
        });
        assert.equal(reusedMe.status, 401);

        const reusedOverview = await fetch(`${baseUrl}/api/admin/overview`, {
          headers: { Cookie: cookie },
        });
        assert.equal(reusedOverview.status, 401);
      }),
  );
});

test("concurrent cold-start login, overview, news seed, and settings requests never return 409", async () => {
  clearAuthRateLimitForTests();
  const samplePass = "WushuTestPass#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-concurrency-secret-key",
    },
    () =>
      withServer(async (baseUrl) => {
        const [loginA, loginB, publicNews, settingsA, settingsB] = await Promise.all([
          fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "admin@sambalpurwushu.org", password: samplePass }),
          }),
          fetch(`${baseUrl}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "admin@sambalpurwushu.org", password: samplePass }),
          }),
          fetch(`${baseUrl}/api/content/news`),
          fetch(`${baseUrl}/api/content/settings`),
          fetch(`${baseUrl}/api/content/settings`),
        ]);
        assert.equal(loginA.status, 200);
        assert.equal(loginB.status, 200);
        assert.equal(publicNews.status, 200);
        assert.equal(settingsA.status, 200);
        assert.equal(settingsB.status, 200);

        const cookie = (loginA.headers.get("set-cookie") || "").split(";")[0];
        const overviews = await Promise.all([
          fetch(`${baseUrl}/api/admin/overview`, { headers: { Cookie: cookie } }),
          fetch(`${baseUrl}/api/admin/overview`, { headers: { Cookie: cookie } }),
        ]);
        assert.equal(overviews[0].status, 200);
        assert.equal(overviews[1].status, 200);
      }),
  );
});
