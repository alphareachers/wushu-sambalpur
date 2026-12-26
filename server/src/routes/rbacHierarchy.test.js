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

test("RBAC Onboarding, Hierarchy Visibility, Audit Trails & Enquiries DPDP Consent", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
  clearAuthRateLimitForTests();

  const superPass = "RootWushu#2026";
  const emails = [];

  await withEnv(
    {
      ADMIN_EMAIL: "admin@sambalpurwushu.org",
      ADMIN_PASSWORD_HASH: hashPassword(superPass),
      AUTH_SECRET: "rbac-hierarchy-test-secret",
      CLIENT_URL: "http://localhost:5174",
    },
    () =>
      withServer(async (baseUrl) => {
        setMailerTransportForTests({
          async sendMail(msg) {
            emails.push(msg);
          },
        });

        const superLogin = await loginAs(baseUrl, "admin@sambalpurwushu.org", superPass);
        const superCookie = superLogin.cookie;

        // Role creation with mandatory assignee credentials + duplicate email lock
        await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Events Coordinator",
            permissions: ["dashboard.view", "events.view", "events.create"],
            initialAdmin: {
              name: "Priya Events",
              email: "events@sambalpurwushu.org",
              password: "EventsPass#2026",
              confirmPassword: "EventsPass#2026",
            },
          }),
        });

        const dupEmailRes = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Duplicate Email Role",
            permissions: ["dashboard.view"],
            initialAdmin: {
              name: "Dup User",
              email: "EVENTS@sambalpurwushu.org",
              password: "OtherPass#2026",
              confirmPassword: "OtherPass#2026",
            },
          }),
        });
        assert.equal(dupEmailRes.status, 409);

        // Forced first-login password setup locks all modules until updated
        const eventsFirst = await loginAs(baseUrl, "events@sambalpurwushu.org", "EventsPass#2026");
        assert.equal(eventsFirst.user.mustChangePassword, true);
        assert.deepEqual(eventsFirst.user.permissions, []);
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/overview`, {
              headers: { Cookie: eventsFirst.cookie },
            })
          ).status,
          403,
        );

        const priyaNewPass = "PriyaNewPass#2026";
        const pwdChange = await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: eventsFirst.cookie,
          },
          body: JSON.stringify({
            currentPassword: "EventsPass#2026",
            newPassword: priyaNewPass,
            confirmPassword: priyaNewPass,
          }),
        });
        assert.equal((await pwdChange.json()).requiresRelogin, true);

        const eventsSecond = await loginAs(baseUrl, "events@sambalpurwushu.org", priyaNewPass);
        assert.equal(eventsSecond.res.status, 200);
        assert.ok(eventsSecond.user.permissions.includes("events.create"));

        // Delegated Admin visibility & hierarchy isolation from Super Admin
        const delegateRole = (
          await (
            await fetch(`${baseUrl}/api/admin/roles`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: superCookie,
              },
              body: JSON.stringify({
                name: "District Delegate",
                permissions: [
                  "dashboard.view",
                  "audit.view",
                  "news.view",
                  "gallery.view",
                  "gallery.upload_images",
                  "admins.view",
                  "admins.create",
                  "admins.assign_role",
                  "roles.view",
                  "roles.create",
                  "roles.edit",
                  "permissions.view",
                  "permissions.assign",
                  "permissions.remove",
                ],
                initialAdmin: {
                  name: "Delegate Lead",
                  email: "delegate@sambalpurwushu.org",
                  password: "DelegatePass#2026",
                  confirmPassword: "DelegatePass#2026",
                },
              }),
            })
          ).json()
        ).item;

        const delFirst = await loginAs(baseUrl, "delegate@sambalpurwushu.org", "DelegatePass#2026");
        await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delFirst.cookie,
          },
          body: JSON.stringify({
            currentPassword: "DelegatePass#2026",
            newPassword: "DelegateNewPass#2026",
            confirmPassword: "DelegateNewPass#2026",
          }),
        });
        const delLogin = await loginAs(
          baseUrl,
          "delegate@sambalpurwushu.org",
          "DelegateNewPass#2026",
        );

        const helperRoleRes = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delLogin.cookie,
          },
          body: JSON.stringify({
            name: "Gallery Helper",
            permissions: ["dashboard.view", "gallery.view", "gallery.upload_images"],
            initialAdmin: {
              name: "Gallery Staff",
              email: "galleryhelper@sambalpurwushu.org",
              password: "GalleryPass#2026",
              confirmPassword: "GalleryPass#2026",
            },
          }),
        });
        assert.equal(helperRoleRes.status, 201);

        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/users`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: delLogin.cookie,
              },
              body: JSON.stringify({
                name: "Sneaky PA",
                email: "sneaky@sambalpurwushu.org",
                roleId: superLogin.user.roleId,
                password: "SneakyPass#2026",
                confirmPassword: "SneakyPass#2026",
              }),
            })
          ).status,
          403,
        );

        const delUsers = await (
          await fetch(`${baseUrl}/api/admin/users`, { headers: { Cookie: delLogin.cookie } })
        ).json();
        assert.equal(
          delUsers.items.some((u) => u.isSuperAdmin),
          false,
        );
        const delRoles = await (
          await fetch(`${baseUrl}/api/admin/roles`, { headers: { Cookie: delLogin.cookie } })
        ).json();
        assert.equal(
          delRoles.items.some((r) => r.isSuperAdmin),
          false,
        );

        // Role permission assignment preserves system roles and grants permissions on lower roles
        const helperRoleId = (await helperRoleRes.json()).item.id;
        const districtSysRole = delRoles.items.find((r) => r.slug === "district_admin");
        const preservedRoleIds = [
          ...(districtSysRole ? [districtSysRole.id] : []),
          delegateRole.id,
          helperRoleId,
        ];
        assert.equal(
          (
            await fetch(`${baseUrl}/api/admin/permissions/news.view/roles`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: delLogin.cookie,
              },
              body: JSON.stringify({ roleIds: preservedRoleIds }),
            })
          ).status,
          200,
        );

        const delAudit = await (
          await fetch(`${baseUrl}/api/admin/audit-logs`, { headers: { Cookie: delLogin.cookie } })
        ).json();
        assert.equal(
          delAudit.items.some((e) => e.actorEmail === "admin@sambalpurwushu.org"),
          false,
        );

        // Enquiries DPDP validation + email HTML escaping
        assert.equal(
          (
            await fetch(`${baseUrl}/api/enquiries`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                senderName: "Aditya Raj",
                phone: "+91 9334121234",
                email: "aditya@gmail.com",
                topic: "General Enquiry",
                message: "Looking for Sambalpur evening Taolu training timings.",
                consentAccepted: false,
              }),
            })
          ).status,
          400,
        );

        const okEnq = await fetch(`${baseUrl}/api/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            senderName: "Aditya Raj",
            phone: "+91 9334121234",
            email: "aditya@gmail.com",
            topic: "General Enquiry",
            message: "Looking for Sambalpur evening Taolu <script>alert(1)</script> timings.",
            consentAccepted: true,
          }),
        });
        assert.equal(okEnq.status, 201);
        const createdEnq = await okEnq.json();
        assert.equal(createdEnq.emailNotified, true);
        const notice = emails[emails.length - 1];
        assert.equal(notice.html.includes("<script>"), false);
        assert.equal(notice.html.includes("&lt;script&gt;"), true);

        const delEnq = await fetch(`${baseUrl}/api/admin/enquiries/${createdEnq.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(delEnq.status, 200);
      }),
  );
});
