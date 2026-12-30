import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { hashPassword } from "../auth/passwords.js";
import { createAdminAccount, createRoleRecord } from "../services/rbac/rbacStore.js";
import { createSessionToken, formatSessionCookie } from "../auth/tokens.js";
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

test("GET /api/admin/meta enforces authentication, blocks incomplete first-login, and returns centralized metadata", async () => {
  clearAuthRateLimitForTests();
  const secret = "admin-meta-test-secret";

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword("SuperPass#2026"),
      AUTH_SECRET: secret,
    },
    () =>
      withServer(async (baseUrl) => {
        const unauthRes = await fetch(`${baseUrl}/api/admin/meta`);
        assert.equal(unauthRes.status, 401);

        const roleRes = await createRoleRecord({
          name: "Meta Viewer",
          description: "Read-only news admin",
          permissions: ["dashboard.view", "news.view"],
        });
        assert.equal(roleRes.ok, true);

        const pendingUser = await createAdminAccount({
          name: "Pending Pass User",
          email: "pending-meta@test.org",
          roleId: roleRes.role.id,
          isActive: true,
          mustChangePassword: true,
          passwordHash: hashPassword("TempPass#2026"),
        });
        const activeUser = await createAdminAccount({
          name: "Active User",
          email: "active-meta@test.org",
          roleId: roleRes.role.id,
          isActive: true,
          passwordHash: hashPassword("ActivePass#2026"),
        });

        const pendingCookie = formatSessionCookie(
          createSessionToken(
            { id: pendingUser.admin.id, email: pendingUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        const blockedRes = await fetch(`${baseUrl}/api/admin/meta`, {
          headers: { Cookie: pendingCookie },
        });
        assert.equal(blockedRes.status, 403);

        const activeCookie = formatSessionCookie(
          createSessionToken(
            { id: activeUser.admin.id, email: activeUser.admin.email, tokenVersion: 0 },
            secret,
          ),
        ).split(";")[0];

        const okRes = await fetch(`${baseUrl}/api/admin/meta`, {
          headers: { Cookie: activeCookie },
        });
        assert.equal(okRes.status, 200);
        const body = await okRes.json();
        assert.equal(body.sections.length, 8);
        assert.equal(body.fieldLimits.events.venue.maxLength, 180);
        assert.ok(Array.isArray(body.permissions));
        assert.ok(body.permissions.includes("news.create"));
        assert.ok(Array.isArray(body.imagePresets));
        assert.ok(body.validation.activityTypes.includes("Camps"));
      }),
  );
});
