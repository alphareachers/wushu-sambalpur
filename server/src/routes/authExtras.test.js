import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { setGoogleVerifierForTests } from "../auth/googleAuth.js";
import { hashPassword } from "../auth/passwords.js";
import { SESSION_INACTIVITY_MS } from "../auth/tokens.js";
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
    setGoogleVerifierForTests(null);
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

test("server enforces 30-minute inactivity timeout and clears idle sessions", async () => {
  assert.equal(SESSION_INACTIVITY_MS, 30 * 60 * 1000);
  clearAuthRateLimitForTests();
  const samplePass = "WushuIdleTest#2026";
  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-idle-timeout-secret-key",
      SESSION_INACTIVITY_MS: "350",
    },
    () =>
      withServer(async (baseUrl) => {
        const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: "admin@sambalpurwushu.org",
            password: samplePass,
          }),
        });
        assert.equal(loginRes.status, 200);
        const cookie = loginRes.headers.get("set-cookie").split(";")[0];

        const immediateMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: cookie },
        });
        assert.equal(immediateMe.status, 200);

        await new Promise((resolve) => setTimeout(resolve, 450));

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

test("Google Sign-In enforces allowlist, email_verified, CSRF, and issues session cookie", async () => {
  clearAuthRateLimitForTests();
  const samplePass = "WushuGoogleTest#2026";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(samplePass),
      AUTH_SECRET: "test-google-auth-secret",
      GOOGLE_CLIENT_ID: undefined,
    },
    () =>
      withServer(async (baseUrl) => {
        const disabledConfig = await (await fetch(`${baseUrl}/api/auth/google/config`)).json();
        assert.equal(disabledConfig.enabled, false);

        const missingConfigRes = await fetch(`${baseUrl}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
          body: JSON.stringify({ credential: "token-123" }),
        });
        assert.equal(missingConfigRes.status, 503);

        await withEnv(
          { GOOGLE_CLIENT_ID: "test-google-client-id.apps.googleusercontent.com" },
          async () => {
            const enabledConfig = await (await fetch(`${baseUrl}/api/auth/google/config`)).json();
            assert.equal(enabledConfig.enabled, true);
            assert.equal(
              enabledConfig.clientId,
              "test-google-client-id.apps.googleusercontent.com",
            );

            const missingCsrf = await fetch(`${baseUrl}/api/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential: "token-123" }),
            });
            assert.equal(missingCsrf.status, 403);

            setGoogleVerifierForTests(async (token) => {
              if (token === "unverified") {
                return { email: "admin@sambalpurwushu.org", email_verified: false };
              }
              if (token === "stranger") {
                return { email: "stranger@gmail.com", email_verified: true };
              }
              if (token === "valid-admin") {
                return { email: "admin@sambalpurwushu.org", email_verified: true };
              }
              throw new Error("invalid token");
            });

            const unverifiedRes = await fetch(`${baseUrl}/api/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
              body: JSON.stringify({ credential: "unverified" }),
            });
            assert.equal(unverifiedRes.status, 401);

            const strangerRes = await fetch(`${baseUrl}/api/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
              body: JSON.stringify({ credential: "stranger" }),
            });
            assert.equal(strangerRes.status, 403);

            const validRes = await fetch(`${baseUrl}/api/auth/google`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Requested-With": "fetch" },
              body: JSON.stringify({ credential: "valid-admin" }),
            });
            assert.equal(validRes.status, 200);
            const setCookie = validRes.headers.get("set-cookie") || "";
            assert.equal(setCookie.includes("Max-Age=604800"), false);
            const cookie = setCookie.split(";")[0];
            const validBody = await validRes.json();
            assert.equal(validBody.user.email, "admin@sambalpurwushu.org");

            const meRes = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } });
            assert.equal(meRes.status, 200);
          },
        );
      }),
  );
});

test("unknown /api/* routes return JSON 404 instead of HTML", async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(res.status, 404);
    assert.ok((res.headers.get("content-type") || "").includes("application/json"));
    const body = await res.json();
    assert.equal(body.error, "API endpoint not found.");
  });
});
