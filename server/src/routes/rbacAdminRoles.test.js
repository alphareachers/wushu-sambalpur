import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { resetAuditMemoryForTests } from "../auth/auditLogger.js";
import { setMailerTransportForTests } from "../auth/mailer.js";
import { hashPassword } from "../auth/passwords.js";
import { ALL_PERMISSION_IDS } from "../auth/permissionRegistry.js";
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

test("RBAC Roles, Permissions, Admin Lifecycle, HTML-escaped Invites & Super Admin Protection", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
  clearAuthRateLimitForTests();

  const superPass = "RootWushu#2026";
  const inviteEmails = [];

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(superPass),
      AUTH_SECRET: "rbac-role-test-secret",
      CLIENT_URL: "http://localhost:5174",
    },
    () =>
      withServer(async (baseUrl) => {
        setMailerTransportForTests({
          async sendMail(msg) {
            inviteEmails.push(msg);
          },
        });

        const superLogin = await loginAs(baseUrl, "admin@sambalpurwushu.org", superPass);
        assert.equal(superLogin.res.status, 200);
        const superCookie = superLogin.cookie;

        const missingAssigneeRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ name: "No Login Role", permissions: ["dashboard.view"] }),
        });
        assert.equal(missingAssigneeRole.status, 400);

        const editorRole = (
          await (
            await fetch(`${baseUrl}/api/admin/roles`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: superCookie,
              },
              body: JSON.stringify({
                name: "News <Editor>",
                description: "Creates and edits news dispatches only",
                permissions: ["dashboard.view", "news.view", "news.create", "news.edit"],
                initialAdmin: {
                  name: "News Lead",
                  email: "newslead@sambalpurwushu.org",
                  password: "NewsPass#2026",
                  confirmPassword: "NewsPass#2026",
                },
              }),
            })
          ).json()
        ).item;

        const viewerRoleBody = await (
          await fetch(`${baseUrl}/api/admin/roles`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superCookie,
            },
            body: JSON.stringify({
              name: "Temp Viewer",
              permissions: ["dashboard.view", "news.view"],
              initialAdmin: {
                name: "Temp User",
                email: "tempviewer@sambalpurwushu.org",
                password: "TempPass#2026",
                confirmPassword: "TempPass#2026",
              },
            }),
          })
        ).json();

        const invalidPermRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ name: "Rogue Role", permissions: ["super.hack_everything"] }),
        });
        assert.equal(invalidPermRole.status, 400);

        const createAdminRes = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Rohan <b>Das</b>",
            email: "rohan@sambalpurwushu.org",
            roleId: editorRole.id,
            isActive: true,
          }),
        });
        assert.equal(createAdminRes.status, 201);
        const rohanAdmin = (await createAdminRes.json()).item;
        assert.equal(inviteEmails.length, 1);
        assert.equal(inviteEmails[0].html.includes("<b>Das</b>"), false);
        assert.equal(inviteEmails[0].html.includes("&lt;b&gt;Das&lt;/b&gt;"), true);
        assert.equal(inviteEmails[0].html.includes("&lt;Editor&gt;"), true);

        const inviteToken = decodeURIComponent(inviteEmails[0].text.match(/token=([^\s]+)/)[1]);
        const rohanPass = "EditorPass#2026";
        assert.equal(
          (
            await fetch(`${baseUrl}/api/auth/accept-invite`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token: inviteToken,
                newPassword: rohanPass,
                confirmPassword: rohanPass,
              }),
            })
          ).status,
          200,
        );

        const rohanLogin = await loginAs(baseUrl, "rohan@sambalpurwushu.org", rohanPass);
        assert.equal(rohanLogin.res.status, 200);
        const rohanCookie = rohanLogin.cookie;

        const createdNewsId = (
          await (
            await fetch(`${baseUrl}/api/admin/content/news`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: rohanCookie,
              },
              body: JSON.stringify({
                title: "Rohan Dispatch",
                date: "2026-12-22",
                summary: "Authorized creation",
              }),
            })
          ).json()
        ).item.id;

        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/content/news/${createdNewsId}`, {
              method: "DELETE",
              headers: { "X-Requested-With": "fetch", Cookie: rohanCookie },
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
                Cookie: rohanCookie,
              },
              body: JSON.stringify({ name: "Escalated", permissions: ALL_PERMISSION_IDS }),
            })
          ).status,
          403,
        );
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: rohanCookie,
              },
              body: JSON.stringify({ roleId: superLogin.user.roleId }),
            })
          ).status,
          403,
        );

        await fetch(`${baseUrl}/api/admin/roles/${editorRole.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "News Editor",
            permissions: ["dashboard.view", "news.view", "news.create", "news.edit", "news.delete"],
          }),
        });
        assert.ok(
          (
            await (
              await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: rohanCookie } })
            ).json()
          ).user.permissions.includes("news.delete"),
        );
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/content/news/${createdNewsId}`, {
              method: "DELETE",
              headers: { "X-Requested-With": "fetch", Cookie: rohanCookie },
            })
          ).status,
          200,
        );

        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/permissions/events.view/roles`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: superCookie,
              },
              body: JSON.stringify({ roleIds: [superLogin.user.roleId, editorRole.id] }),
            })
          ).status,
          200,
        );

        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/roles/${editorRole.id}`, {
              method: "DELETE",
              headers: { "X-Requested-With": "fetch", Cookie: superCookie },
            })
          ).status,
          409,
        );
        await fetch(`${baseUrl}/api/admin/users/${viewerRoleBody.createdAdmin.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/roles/${viewerRoleBody.item.id}`, {
              method: "DELETE",
              headers: { "X-Requested-With": "fetch", Cookie: superCookie },
            })
          ).status,
          200,
        );

        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/roles/${superLogin.user.roleId}`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: superCookie,
              },
              body: JSON.stringify({ permissions: ["dashboard.view"] }),
            })
          ).status,
          403,
        );
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/roles/${superLogin.user.roleId}`, {
              method: "DELETE",
              headers: { "X-Requested-With": "fetch", Cookie: superCookie },
            })
          ).status,
          403,
        );

        await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ isActive: false }),
        });
        assert.equal(
          (await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: rohanCookie } })).status,
          401,
        );
        assert.equal(
          (await loginAs(baseUrl, "rohan@sambalpurwushu.org", rohanPass)).res.status,
          403,
        );

        await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/users/${superLogin.user.id}`, {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: superCookie,
              },
              body: JSON.stringify({ isActive: false }),
            })
          ).status,
          400,
        );

        const permMetaRes = await fetch(`${baseUrl}/api/admin/permissions/news.create/meta`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ description: "Updated editorial news creation description" }),
        });
        assert.equal(permMetaRes.status, 200);
        assert.equal((await permMetaRes.json()).item.id, "news.create");
      }),
  );
});
