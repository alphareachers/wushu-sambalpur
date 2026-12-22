import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import { SESSION_INACTIVITY_MS } from "../auth/tokens.js";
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

test("POST /api/auth/login returns 503 when server auth env is not configured", async () => {
  clearAuthRateLimitForTests();
  await withEnv(
    { ADMIN_EMAIL: undefined, ADMIN_PASSWORD_HASH: undefined, AUTH_SECRET: undefined },
    () =>
      withServer(async (baseUrl) => {
        const res = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "districtAdmin",
            email: "admin@example.com",
            password: "some-password",
          }),
        });
        assert.equal(res.status, 503);
      }),
  );
});

test("POST /api/auth/login restricts non-admin portals and verifies admin session", async () => {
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
        const blockedPortal = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "editor",
            email: "admin@sambalpurwushu.org",
            password: samplePass,
          }),
        });
        assert.equal(blockedPortal.status, 403);

        const wrongPass = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "districtAdmin",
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
            portal: "districtAdmin",
            email: "admin@sambalpurwushu.org",
            password: samplePass,
            rememberMe: true,
          }),
        });
        assert.equal(okLogin.status, 200);
        const setCookie = okLogin.headers.get("set-cookie") || "";
        assert.ok(setCookie.includes("Max-Age=604800"));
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
              portal: "districtAdmin",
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
            portal: "districtAdmin",
            email: "admin@sambalpurwushu.org",
            password: "CorrectPass#2026",
          }),
        });
        assert.equal(blocked.status, 429);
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
            portal: "districtAdmin",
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

test("server enforces 30-minute inactivity timeout and clears idle sessions", async () => {
  assert.equal(SESSION_INACTIVITY_MS, 30 * 60 * 1000);
  clearAuthRateLimitForTests();
  const samplePass = "WushuIdleTest#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-idle-timeout-secret-key",
      SESSION_INACTIVITY_MS: "80",
    },
    () =>
      withServer(async (baseUrl) => {
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            portal: "districtAdmin",
            email: "admin@sambalpurwushu.org",
            password: samplePass,
            rememberMe: true,
          }),
        });
        assert.equal(loginRes.status, 200);
        const cookie = loginRes.headers.get("set-cookie").split(";")[0];

        const immediateMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: cookie },
        });
        assert.equal(immediateMe.status, 200);

        await new Promise((resolve) => setTimeout(resolve, 120));

        const idleOverview = await fetch(`${baseUrl}/api/admin/overview`, {
          headers: { Cookie: cookie },
        });
        assert.equal(idleOverview.status, 401);
        const body = await idleOverview.json();
        assert.equal(body.expired, true);
        assert.ok((idleOverview.headers.get("set-cookie") || "").includes("Max-Age=0"));

        const followUpMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: cookie },
        });
        assert.equal(followUpMe.status, 401);
      }),
  );
});
