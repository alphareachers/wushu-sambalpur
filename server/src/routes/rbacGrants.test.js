import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { resetAuditMemoryForTests } from "../auth/auditLogger.js";
import { setMailerTransportForTests } from "../auth/mailer.js";
import { hashPassword } from "../auth/passwords.js";
import { resetRbacMemoryForTests } from "../auth/rbacStore.js";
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

test("Three-tier hierarchy: District Administrator portal hides IT Super Admin and manages lower association roles", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
  clearAuthRateLimitForTests();

  const itPass = "PlatformIT#2026";
  const districtPass = "DistrictHead#2026";

  await withEnv(
    {
      SUPER_ADMIN_NAME: "IT Platform Root",
      SUPER_ADMIN_EMAIL: "it-root@sambalpurwushu.org",
      SUPER_ADMIN_PASSWORD_HASH: hashPassword(itPass),
      ADMIN_NAME: "District Administrator",
      ADMIN_EMAIL: "district@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(districtPass),
      ADMIN_ROLE: "district_admin",
      AUTH_SECRET: "three-tier-hierarchy-secret",
    },
    () =>
      withServer(async (baseUrl) => {
        const districtLogin = await loginAs(baseUrl, "district@sambalpurwushu.org", districtPass);
        assert.equal(districtLogin.res.status, 200);
        assert.equal(districtLogin.user.roleSlug, "district_admin");
        assert.equal(districtLogin.user.roleName, "District Administrator");
        assert.equal(districtLogin.user.isSuperAdmin, false);

        const rolesRes = await fetch(`${baseUrl}/api/admin/roles`, {
          headers: { Cookie: districtLogin.cookie },
        });
        assert.equal(rolesRes.status, 200);
        const visibleRoles = (await rolesRes.json()).items;
        assert.ok(visibleRoles.some((r) => r.slug === "district_admin"));
        assert.equal(
          visibleRoles.some((r) => r.slug === "super_admin"),
          false,
        );

        const adminsRes = await fetch(`${baseUrl}/api/admin/users`, {
          headers: { Cookie: districtLogin.cookie },
        });
        assert.equal(adminsRes.status, 200);
        const visibleAdmins = (await adminsRes.json()).items;
        assert.equal(
          visibleAdmins.some((u) => u.isSuperAdmin),
          false,
        );
      }),
  );
});

test("canGrant boundaries block privilege escalation, self-role edits, system-role permission edits, and stronger account takeover", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
  clearAuthRateLimitForTests();

  const itPass = "PlatformIT#2026";
  const districtPass = "DistrictHead#2026";
  const sentNotices = [];
  const originalFetch = globalThis.fetch;

  await withEnv(
    {
      SUPER_ADMIN_NAME: "IT Platform Root",
      SUPER_ADMIN_EMAIL: "it-root@sambalpurwushu.org",
      SUPER_ADMIN_PASSWORD_HASH: hashPassword(itPass),
      ADMIN_NAME: "District Administrator",
      ADMIN_EMAIL: "district@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(districtPass),
      ADMIN_ROLE: "district_admin",
      RESEND_API_KEY: "re_test_grant_bounds",
      RESEND_FROM: "Sambalpur Wushu <no-reply@sambalpurwushu.org>",
      AUTH_SECRET: "grant-bounds-test-secret-key",
    },
    async () => {
      globalThis.fetch = async (url, init) => {
        if (String(url).startsWith("https://api.resend.com/emails")) {
          const payload = JSON.parse(String(init?.body || "{}"));
          sentNotices.push(payload);
          return new Response(JSON.stringify({ id: "email-ok" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return originalFetch(url, init);
      };

      try {
        await withServer(async (baseUrl) => {
          const itLogin = await loginAs(baseUrl, "it-root@sambalpurwushu.org", itPass);
          const districtLogin = await loginAs(baseUrl, "district@sambalpurwushu.org", districtPass);

          const roles = (
            await (
              await fetch(`${baseUrl}/api/admin/roles`, { headers: { Cookie: itLogin.cookie } })
            ).json()
          ).items;
          const districtRole = roles.find((r) => r.slug === "district_admin");
          assert.ok(districtRole);

          const coordRes = await fetch(`${baseUrl}/api/admin/roles`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: itLogin.cookie,
            },
            body: JSON.stringify({
              name: "Coordinator",
              description: "Limited coordinator",
              permissions: [
                "dashboard.view",
                "admins.view",
                "admins.create",
                "admins.edit",
                "admins.assign_role",
                "roles.view",
                "roles.create",
                "roles.edit",
                "permissions.view",
                "permissions.assign",
                "permissions.remove",
              ],
              initialAdmin: {
                name: "Coord User",
                email: "coord@sambalpurwushu.org",
                password: "CoordInit#2026",
                confirmPassword: "CoordInit#2026",
              },
            }),
          });
          assert.equal(coordRes.status, 201);
          const coordRole = (await coordRes.json()).item;

          const initCoord = await loginAs(baseUrl, "coord@sambalpurwushu.org", "CoordInit#2026");
          await fetch(`${baseUrl}/api/auth/change-password`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: initCoord.cookie,
            },
            body: JSON.stringify({
              currentPassword: "CoordInit#2026",
              newPassword: "CoordFinal#2026",
              confirmPassword: "CoordFinal#2026",
            }),
          });
          const coordLogin = await loginAs(baseUrl, "coord@sambalpurwushu.org", "CoordFinal#2026");

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/users`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({
                  name: "Escalated User",
                  email: "escalated@sambalpurwushu.org",
                  roleId: districtRole.id,
                  password: "EscPass#2026",
                  confirmPassword: "EscPass#2026",
                }),
              })
            ).status,
            403,
          );

          const helperId = (
            await (
              await fetch(`${baseUrl}/api/admin/users`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({
                  name: "Helper User",
                  email: "helper@sambalpurwushu.org",
                  roleId: coordRole.id,
                  password: "HelpPass#2026",
                  confirmPassword: "HelpPass#2026",
                }),
              })
            ).json()
          ).item.id;

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/users/${helperId}`, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({ roleId: districtRole.id }),
              })
            ).status,
            403,
          );

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/roles`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({
                  name: "Rogue News Role",
                  permissions: ["dashboard.view", "news.delete"],
                  initialAdmin: {
                    name: "Rogue Staff",
                    email: "rogue@sambalpurwushu.org",
                    password: "RoguePass#2026",
                    confirmPassword: "RoguePass#2026",
                  },
                }),
              })
            ).status,
            403,
          );

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/roles/${coordRole.id}`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({
                  permissions: [...coordRole.permissions, "news.delete"],
                }),
              })
            ).status,
            403,
          );

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/permissions/news.view/roles`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: districtLogin.cookie,
                },
                body: JSON.stringify({ roleIds: [] }),
              })
            ).status,
            403,
          );

          assert.equal(
            (
              await fetch(`${baseUrl}/api/admin/users/${districtLogin.user.id}`, {
                method: "PATCH",
                headers: {
                  "Content-Type": "application/json",
                  "X-Requested-With": "fetch",
                  Cookie: coordLogin.cookie,
                },
                body: JSON.stringify({ email: "attacker-owned@sambalpurwushu.org" }),
              })
            ).status,
            403,
          );

          const legalEmailChange = await fetch(
            `${baseUrl}/api/admin/users/${districtLogin.user.id}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: itLogin.cookie,
              },
              body: JSON.stringify({ email: "district-updated@sambalpurwushu.org" }),
            },
          );
          assert.equal(legalEmailChange.status, 200);
          assert.equal(
            (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: districtLogin.cookie } }))
              .status,
            401,
          );
          assert.ok(
            sentNotices.some((msg) =>
              Array.isArray(msg.to)
                ? msg.to.includes("district@sambalpurwushu.org")
                : msg.to === "district@sambalpurwushu.org",
            ),
          );
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    },
  );
});
