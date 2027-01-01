import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { setMailerTransportForTests } from "../emails/mailer.js";
import { hashPassword } from "../auth/passwords.js";
import { consumePasswordResetCode, setPasswordResetToken } from "../services/rbac/rbacStore.js";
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
    setMailerTransportForTests(null);
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
}

async function loginAs(baseUrl, email, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const cookie = (res.headers.get("set-cookie") || "").split(";")[0];
  const body = await res.json();
  return { res, cookie, user: body.user };
}

test("Authentication lifecycle: change password invalidates old sessions, forgot/reset/expired/reused links & non-enumerating delivery failures", async () => {
  clearAuthRateLimitForTests();

  const initialPass = "SuperAdmin#2026";
  const nextPass = "UpdatedSuper#2026";
  const recoveredPass = "RecoveredSuper#2026";
  const sentEmails = [];

  await withEnv(
    {
      ADMIN_NAME: "Root <img src=x onerror=alert(1)>",
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(initialPass),
      AUTH_SECRET: "rbac-test-secret",
      CLIENT_URL: "http://localhost:5174",
      RESEND_API_KEY: undefined,
      RESEND_FROM: undefined,
      SMTP_HOST: undefined,
      SMTP_PORT: undefined,
      SMTP_FROM: undefined,
    },
    () =>
      withServer(async (baseUrl) => {
        const sessionA = await loginAs(baseUrl, "admin@sambalpurwushu.org", initialPass);
        const sessionB = await loginAs(baseUrl, "admin@sambalpurwushu.org", initialPass);
        assert.equal(sessionA.res.status, 200);
        assert.equal(sessionB.res.status, 200);

        const unconfiguredForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "admin@sambalpurwushu.org" }),
        });
        assert.equal(unconfiguredForgot.status, 503);
        const unconfiguredBody = await unconfiguredForgot.json();
        assert.equal(unconfiguredBody.error.includes(".env"), false);
        assert.equal(unconfiguredBody.error.includes("RESEND_API_KEY"), false);

        const badCurrent = await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: sessionA.cookie,
          },
          body: JSON.stringify({
            currentPassword: "WrongPass#1",
            newPassword: nextPass,
            confirmPassword: nextPass,
          }),
        });
        assert.equal(badCurrent.status, 401);

        const changed = await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: sessionA.cookie,
          },
          body: JSON.stringify({
            currentPassword: initialPass,
            newPassword: nextPass,
            confirmPassword: nextPass,
          }),
        });
        assert.equal(changed.status, 200);
        const refreshedCookie = (changed.headers.get("set-cookie") || "").split(";")[0];

        assert.equal(
          (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: sessionB.cookie } })).status,
          401,
        );
        assert.equal(
          (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: refreshedCookie } })).status,
          200,
        );

        // Delivery errors must still return generic non-enumerating 200
        setMailerTransportForTests({
          async sendMail() {
            throw new Error("Simulated Resend outage");
          },
        });
        const failedDeliveryForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "admin@sambalpurwushu.org" }),
        });
        assert.equal(failedDeliveryForgot.status, 200);

        setMailerTransportForTests({
          async sendMail(msg) {
            sentEmails.push(msg);
          },
        });

        const unknownForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "nobody@sambalpurwushu.org" }),
        });
        assert.equal(unknownForgot.status, 200);
        assert.equal(sentEmails.length, 0);

        const knownForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "admin@sambalpurwushu.org" }),
        });
        assert.equal(knownForgot.status, 200);
        assert.equal(sentEmails.length, 1);
        assert.equal(sentEmails[0].html.includes("<img src=x"), false);
        assert.equal(sentEmails[0].html.includes("&lt;img src=x"), true);

        const match = sentEmails[0].text.match(/token=([^\s]+)/);
        assert.ok(match && match[1]);
        const resetToken = decodeURIComponent(match[1]);

        const resetOk = await fetch(`${baseUrl}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: resetToken,
            newPassword: recoveredPass,
            confirmPassword: recoveredPass,
          }),
        });
        assert.equal(resetOk.status, 200);

        const reusedReset = await fetch(`${baseUrl}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: resetToken,
            newPassword: "AnotherPass#2026",
            confirmPassword: "AnotherPass#2026",
          }),
        });
        assert.equal(reusedReset.status, 400);

        await setPasswordResetToken(sessionA.user.id, "expired-raw-token", -1000);
        const expiredReset = await fetch(`${baseUrl}/api/auth/reset-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: "expired-raw-token",
            newPassword: "ExpiredPass#2026",
            confirmPassword: "ExpiredPass#2026",
          }),
        });
        assert.equal(expiredReset.status, 400);

        const loginRecovered = await loginAs(baseUrl, "admin@sambalpurwushu.org", recoveredPass);
        assert.equal(loginRecovered.res.status, 200);

        const auditRes = await fetch(`${baseUrl}/api/admin/audit-logs`, {
          headers: { Cookie: loginRecovered.cookie },
        });
        assert.equal(auditRes.status, 200);
        const serialized = JSON.stringify((await auditRes.json()).items);
        assert.ok(serialized.includes("auth.password_changed"));
        assert.ok(serialized.includes("auth.password_reset_completed"));
        assert.equal(serialized.includes(recoveredPass), false);
        assert.equal(serialized.includes(resetToken), false);
      }),
  );
});

test("Password recovery delivers 6-digit OTP via Resend API for any role and enforces brute-force lockout", async () => {
  clearAuthRateLimitForTests();

  const superPass = "RootWushu#2026";
  const roleUserPass = "InitialRole#2026";
  const resendRequests = [];
  const originalFetch = globalThis.fetch;

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(superPass),
      AUTH_SECRET: "resend-otp-test-secret",
      CLIENT_URL: "http://localhost:5174",
      RESEND_API_KEY: "re_test_mock_key_only",
      RESEND_FROM: "Sambalpur Wushu <onboarding@resend.dev>",
    },
    async () => {
      globalThis.fetch = async (url, init) => {
        if (String(url) === "https://api.resend.com/emails") {
          const parsedBody = JSON.parse(init?.body || "{}");
          resendRequests.push({
            authHeader: init?.headers?.Authorization || init?.headers?.authorization,
            body: parsedBody,
          });
          return new Response(JSON.stringify({ id: `re_msg_${resendRequests.length}` }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return originalFetch(url, init);
      };

      try {
        await withServer(async (baseUrl) => {
          const superLogin = await loginAs(baseUrl, "admin@sambalpurwushu.org", superPass);
          assert.equal(superLogin.res.status, 200);

          const roleRes = await fetch(`${baseUrl}/api/admin/roles`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superLogin.cookie,
            },
            body: JSON.stringify({
              name: "Content Editor",
              permissions: ["dashboard.view", "news.view", "news.edit"],
              initialAdmin: {
                name: "Sonia Editor",
                email: "editor@sambalpurwushu.org",
                password: roleUserPass,
                confirmPassword: roleUserPass,
              },
            }),
          });
          assert.equal(roleRes.status, 201);

          const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "editor@sambalpurwushu.org" }),
          });
          assert.equal(forgotRes.status, 200);
          assert.equal(resendRequests.length, 1);
          assert.equal(resendRequests[0].authHeader, "Bearer re_test_mock_key_only");
          assert.deepEqual(resendRequests[0].body.to, ["editor@sambalpurwushu.org"]);

          const recoveryCode = resendRequests[0].body.text.match(/recovery code is:\s*(\d{6})/i)[1];
          const wrongCode = recoveryCode === "111111" ? "222222" : "111111";
          for (let i = 0; i < 5; i += 1) {
            const badTry = await fetch(`${baseUrl}/api/auth/reset-password`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: "editor@sambalpurwushu.org",
                code: wrongCode,
                newPassword: "RecoveredRole#2026",
                confirmPassword: "RecoveredRole#2026",
              }),
            });
            assert.equal(badTry.status, 400);
          }

          const blockedOldCode = await fetch(`${baseUrl}/api/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: "editor@sambalpurwushu.org",
              code: recoveryCode,
              newPassword: "RecoveredRole#2026",
              confirmPassword: "RecoveredRole#2026",
            }),
          });
          assert.equal(blockedOldCode.status, 400);

          async function requestOtp() {
            const idx = resendRequests.length;
            const res = await fetch(`${baseUrl}/api/auth/forgot-password`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email: "editor@sambalpurwushu.org" }),
            });
            assert.equal(res.status, 200);
            return resendRequests[idx].body.text.match(/recovery code is:\s*(\d{6})/i)[1];
          }

          const freshCode = await requestOtp();
          const newRolePass = "EditorRecovered#2026";
          const resetOk = await fetch(`${baseUrl}/api/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: "editor@sambalpurwushu.org",
              code: freshCode,
              newPassword: newRolePass,
              confirmPassword: newRolePass,
            }),
          });
          assert.equal(resetOk.status, 200);

          const loginAfterReset = await loginAs(baseUrl, "editor@sambalpurwushu.org", newRolePass);
          assert.equal(loginAfterReset.res.status, 200);
          assert.equal(loginAfterReset.user.mustChangePassword, false);
          assert.ok(loginAfterReset.user.permissions.includes("news.edit"));

          const raceCode = await requestOtp();
          const badGuess = raceCode === "333333" ? "444444" : "333333";
          const wrongHash = hashPassword("ConcurrentHack#2026");
          const parallelWrongTries = await Promise.all(
            Array.from({ length: 12 }, () =>
              consumePasswordResetCode("editor@sambalpurwushu.org", badGuess, wrongHash),
            ),
          );
          assert.ok(parallelWrongTries.every((entry) => entry.ok === false));
          assert.ok(
            parallelWrongTries.filter((entry) => entry.error === "Recovery code is incorrect.")
              .length <= 4,
          );
          assert.equal(
            (await consumePasswordResetCode("editor@sambalpurwushu.org", raceCode, wrongHash)).ok,
            false,
          );

          const singleUseCode = await requestOtp();
          const [firstUse, secondUse] = await Promise.all([
            consumePasswordResetCode(
              "editor@sambalpurwushu.org",
              singleUseCode,
              hashPassword("SingleUsePassA#2026"),
            ),
            consumePasswordResetCode(
              "editor@sambalpurwushu.org",
              singleUseCode,
              hashPassword("SingleUsePassB#2026"),
            ),
          ]);
          assert.equal([firstUse.ok, secondUse.ok].filter(Boolean).length, 1);
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    },
  );
});
