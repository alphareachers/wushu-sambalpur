import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { resetAuditMemoryForTests } from "../auth/auditLogger.js";
import { setMailerTransportForTests } from "../auth/mailer.js";
import { hashPassword } from "../auth/passwords.js";
import { ALL_PERMISSION_IDS } from "../auth/permissionRegistry.js";
import { resetRbacMemoryForTests, setPasswordResetToken } from "../auth/rbacStore.js";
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
    body: JSON.stringify({ portal: "districtAdmin", email, password }),
  });
  const cookie = (res.headers.get("set-cookie") || "").split(";")[0];
  const body = await res.json();
  return { res, cookie, user: body.user };
}

test("Authentication lifecycle: change password invalidates old sessions, forgot/reset/expired/reused links", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
  clearAuthRateLimitForTests();

  const initialPass = "SuperAdmin#2026";
  const nextPass = "UpdatedSuper#2026";
  const recoveredPass = "RecoveredSuper#2026";
  const sentEmails = [];

  await withEnv(
    {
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
        // 1. Login and confirm two independent session cookies
        const sessionA = await loginAs(baseUrl, "admin@sambalpurwushu.org", initialPass);
        const sessionB = await loginAs(baseUrl, "admin@sambalpurwushu.org", initialPass);
        assert.equal(sessionA.res.status, 200);
        assert.equal(sessionB.res.status, 200);

        // 2. Forgot password must not pretend to send when SMTP is not configured
        const unconfiguredForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: "admin@sambalpurwushu.org" }),
        });
        assert.equal(unconfiguredForgot.status, 503);

        // 3. Change password inside sessionA invalidates sessionB while refreshing sessionA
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

        const oldSessionCheck = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: sessionB.cookie },
        });
        assert.equal(oldSessionCheck.status, 401);

        const currentSessionCheck = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: refreshedCookie },
        });
        assert.equal(currentSessionCheck.status, 200);

        // 4. Configure test mailer, verify generic response for unknown email & real reset link delivery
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

        const match = sentEmails[0].text.match(/token=([^\s]+)/);
        assert.ok(match && match[1]);
        const resetToken = decodeURIComponent(match[1]);

        // 5. Reset password with valid link, then confirm token reuse is blocked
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

        // 6. Expired reset token must be rejected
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

        // Audit log verification without leaking secrets
        const auditRes = await fetch(`${baseUrl}/api/admin/audit-logs`, {
          headers: { Cookie: loginRecovered.cookie },
        });
        assert.equal(auditRes.status, 200);
        const auditBody = await auditRes.json();
        const serialized = JSON.stringify(auditBody.items);
        assert.ok(serialized.includes("auth.password_changed"));
        assert.ok(serialized.includes("auth.password_reset_completed"));
        assert.equal(serialized.includes(recoveredPass), false);
        assert.equal(serialized.includes(resetToken), false);
      }),
  );
});

test("RBAC Roles, Permissions, Admin Lifecycle & Super Admin Protection", async () => {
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

        // Creating a role without mandatory assignee name/email/password must fail (400)
        const missingAssigneeRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "No Login Role",
            permissions: ["dashboard.view"],
          }),
        });
        assert.equal(missingAssigneeRole.status, 400);

        // Create custom role (News Editor) & another role (Temp Viewer) with mandatory credentials
        const createEditorRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "News Editor",
            description: "Creates and edits news dispatches only",
            permissions: ["dashboard.view", "news.view", "news.create", "news.edit"],
            initialAdmin: {
              name: "News Lead",
              email: "newslead@sambalpurwushu.org",
              password: "NewsPass#2026",
              confirmPassword: "NewsPass#2026",
            },
          }),
        });
        assert.equal(createEditorRole.status, 201);
        const editorRole = (await createEditorRole.json()).item;

        const createViewerRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Temp Viewer",
            description: "Temporary read role",
            permissions: ["dashboard.view", "news.view"],
            initialAdmin: {
              name: "Temp User",
              email: "tempviewer@sambalpurwushu.org",
              password: "TempPass#2026",
              confirmPassword: "TempPass#2026",
            },
          }),
        });
        assert.equal(createViewerRole.status, 201);
        const viewerRoleBody = await createViewerRole.json();
        const viewerRole = viewerRoleBody.item;
        const tempViewerAdminId = viewerRoleBody.createdAdmin.id;

        // Invalid / unregistered permission key must be rejected
        const invalidPermRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Rogue Role",
            permissions: ["super.hack_everything"],
          }),
        });
        assert.equal(invalidPermRole.status, 400);

        // Invite new admin with News Editor role and activate account via invite token
        const createAdminRes = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Rohan Das",
            email: "rohan@sambalpurwushu.org",
            roleId: editorRole.id,
            isActive: true,
          }),
        });
        assert.equal(createAdminRes.status, 201);
        const rohanAdmin = (await createAdminRes.json()).item;
        assert.equal(inviteEmails.length, 1);

        const inviteToken = decodeURIComponent(inviteEmails[0].text.match(/token=([^\s]+)/)[1]);
        const rohanPass = "EditorPass#2026";
        const acceptRes = await fetch(`${baseUrl}/api/auth/accept-invite`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: inviteToken,
            newPassword: rohanPass,
            confirmPassword: rohanPass,
          }),
        });
        assert.equal(acceptRes.status, 200);

        const rohanLogin = await loginAs(baseUrl, "rohan@sambalpurwushu.org", rohanPass);
        assert.equal(rohanLogin.res.status, 200);
        const rohanCookie = rohanLogin.cookie;

        // Verify News Editor can create news, cannot delete news, cannot manage roles or admins
        const allowedNews = await fetch(`${baseUrl}/api/admin/content/news`, {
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
        });
        assert.equal(allowedNews.status, 201);
        const createdNewsId = (await allowedNews.json()).item.id;

        const deniedDelete = await fetch(`${baseUrl}/api/admin/content/news/${createdNewsId}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: rohanCookie },
        });
        assert.equal(deniedDelete.status, 403);

        const deniedRoleCreate = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: rohanCookie,
          },
          body: JSON.stringify({ name: "Escalated", permissions: ALL_PERMISSION_IDS }),
        });
        assert.equal(deniedRoleCreate.status, 403);

        const deniedSelfRoleUpgrade = await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: rohanCookie,
          },
          body: JSON.stringify({ roleId: superLogin.user.roleId }),
        });
        assert.equal(deniedSelfRoleUpgrade.status, 403);

        // Live permission inheritance: update News Editor role to add news.delete -> takes effect immediately!
        const updateRoleRes = await fetch(`${baseUrl}/api/admin/roles/${editorRole.id}`, {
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
        assert.equal(updateRoleRes.status, 200);

        const rohanMeAfterEdit = await (
          await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: rohanCookie } })
        ).json();
        assert.ok(rohanMeAfterEdit.user.permissions.includes("news.delete"));

        const nowAllowedDelete = await fetch(`${baseUrl}/api/admin/content/news/${createdNewsId}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: rohanCookie },
        });
        assert.equal(nowAllowedDelete.status, 200);

        // Permission Matrix toggle endpoint assigns/removes permission from role cleanly
        const assignEventsPerm = await fetch(`${baseUrl}/api/admin/permissions/events.view/roles`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ roleIds: [superLogin.user.roleId, editorRole.id] }),
        });
        assert.equal(assignEventsPerm.status, 200);

        // Prevent deletion of assigned role (News Editor); allow deletion of unassigned role (Temp Viewer)
        const deleteAssignedRole = await fetch(`${baseUrl}/api/admin/roles/${editorRole.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(deleteAssignedRole.status, 409);

        const removeTempUser = await fetch(`${baseUrl}/api/admin/users/${tempViewerAdminId}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(removeTempUser.status, 200);

        const deleteUnassignedRole = await fetch(`${baseUrl}/api/admin/roles/${viewerRole.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(deleteUnassignedRole.status, 200);

        // Prevent modifying Super Admin role or deactivating/deleting last Super Admin
        const stripSuperRole = await fetch(`${baseUrl}/api/admin/roles/${superLogin.user.roleId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ permissions: ["dashboard.view"] }),
        });
        assert.equal(stripSuperRole.status, 403);

        const deleteSuperRole = await fetch(
          `${baseUrl}/api/admin/roles/${superLogin.user.roleId}`,
          { method: "DELETE", headers: { "X-Requested-With": "fetch", Cookie: superCookie } },
        );
        assert.equal(deleteSuperRole.status, 403);

        // Deactivate Rohan -> immediate 401 on existing session and 403 on fresh login
        const deactivateRohan = await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ isActive: false }),
        });
        assert.equal(deactivateRohan.status, 200);

        const rohanStaleMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: rohanCookie },
        });
        assert.equal(rohanStaleMe.status, 401);

        const rohanLockedLogin = await loginAs(baseUrl, "rohan@sambalpurwushu.org", rohanPass);
        assert.equal(rohanLockedLogin.res.status, 403);

        // Delete Rohan
        const deleteRohan = await fetch(`${baseUrl}/api/admin/users/${rohanAdmin.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(deleteRohan.status, 200);

        // Verify last active Super Admin cannot be demoted by creating second super admin vs demoting last
        const promoteRoleCheck = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Inactive Super",
            email: "super2@sambalpurwushu.org",
            roleId: superLogin.user.roleId,
            isActive: false,
          }),
        });
        assert.equal(promoteRoleCheck.status, 201);

        // Cannot deactivate last active Super Admin even via direct API (or self)
        const deactivateLastSuper = await fetch(
          `${baseUrl}/api/admin/users/${superLogin.user.id}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superCookie,
            },
            body: JSON.stringify({ isActive: false }),
          },
        );
        assert.equal(deactivateLastSuper.status, 400);

        // Permission metadata update succeeds and preserves system key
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
        const permMetaJson = await permMetaRes.json();
        assert.equal(permMetaJson.item.id, "news.create");

        // Reassign role via PATCH /api/admin/users/:id -> verify role change works
        const viewerRole2 = await (
          await fetch(`${baseUrl}/api/admin/roles`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superCookie,
            },
            body: JSON.stringify({
              name: "Audit Viewer",
              permissions: ["dashboard.view", "audit.view"],
              initialAdmin: {
                name: "Audit Person",
                email: "auditviewer@sambalpurwushu.org",
                password: "AuditPass#2026",
                confirmPassword: "AuditPass#2026",
              },
            }),
          })
        ).json();
        const reassigned = await fetch(
          `${baseUrl}/api/admin/users/${promoteRoleCheck.json ? (await (await fetch(`${baseUrl}/api/admin/users?search=super2`, { headers: { Cookie: superCookie } })).json()).items[0].id : ""}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: superCookie,
            },
            body: JSON.stringify({ roleId: viewerRole2.item.id }),
          },
        );
        assert.equal(reassigned.status, 200);

        // Create role with mandatory initialAdmin credentials -> first login locked to Change Password
        const roleWithLoginRes = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Events Coordinator",
            description: "Manages camps and events",
            permissions: ["dashboard.view", "events.view", "events.create"],
            initialAdmin: {
              name: "Priya Events",
              email: "events@sambalpurwushu.org",
              password: "EventsPass#2026",
              confirmPassword: "EventsPass#2026",
            },
          }),
        });
        assert.equal(roleWithLoginRes.status, 201);
        const roleWithLoginBody = await roleWithLoginRes.json();
        assert.equal(roleWithLoginBody.item.assignedCount, 1);
        assert.equal(roleWithLoginBody.createdAdmin.email, "events@sambalpurwushu.org");

        // Same email cannot be registered again under ANY role (case-insensitive)
        const dupRoleEmailRes = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Another Role",
            permissions: ["dashboard.view"],
            initialAdmin: {
              name: "Duplicate Email User",
              email: "EVENTS@sambalpurwushu.org",
              password: "OtherPass#2026",
              confirmPassword: "OtherPass#2026",
            },
          }),
        });
        assert.equal(dupRoleEmailRes.status, 409);

        const dupUserEmailRes = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Duplicate Super Email",
            email: "Admin@SambalpurWushu.org",
            roleId: viewerRole2.item.id,
            isActive: true,
            password: "OtherPass#2026",
            confirmPassword: "OtherPass#2026",
          }),
        });
        assert.equal(dupUserEmailRes.status, 409);

        const eventsFirstLogin = await loginAs(
          baseUrl,
          "events@sambalpurwushu.org",
          "EventsPass#2026",
        );
        assert.equal(eventsFirstLogin.res.status, 200);
        assert.equal(eventsFirstLogin.user.mustChangePassword, true);
        assert.deepEqual(eventsFirstLogin.user.permissions, []);

        // Blocked from dashboard overview & module APIs until password is changed
        const blockedOverview = await fetch(`${baseUrl}/api/admin/overview`, {
          headers: { Cookie: eventsFirstLogin.cookie },
        });
        assert.equal(blockedOverview.status, 403);
        const blockedEventsWrite = await fetch(`${baseUrl}/api/admin/content/events`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: eventsFirstLogin.cookie,
          },
          body: JSON.stringify({ title: "Should Block" }),
        });
        assert.equal(blockedEventsWrite.status, 403);

        // Change password -> triggers requiresRelogin & clears cookie
        const priyaNewPass = "PriyaNewPass#2026";
        const eventsPwdChange = await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: eventsFirstLogin.cookie,
          },
          body: JSON.stringify({
            currentPassword: "EventsPass#2026",
            newPassword: priyaNewPass,
            confirmPassword: priyaNewPass,
          }),
        });
        assert.equal(eventsPwdChange.status, 200);
        const eventsPwdChangeJson = await eventsPwdChange.json();
        assert.equal(eventsPwdChangeJson.requiresRelogin, true);

        const eventsAfterChangeMe = await fetch(`${baseUrl}/api/auth/me`, {
          headers: { Cookie: eventsFirstLogin.cookie },
        });
        assert.equal(eventsAfterChangeMe.status, 401);

        // Re-login with personal password grants full role permissions
        const eventsSecondLogin = await loginAs(baseUrl, "events@sambalpurwushu.org", priyaNewPass);
        assert.equal(eventsSecondLogin.res.status, 200);
        assert.equal(eventsSecondLogin.user.mustChangePassword, false);
        assert.ok(eventsSecondLogin.user.permissions.includes("events.create"));

        const unlockedOverview = await fetch(`${baseUrl}/api/admin/overview`, {
          headers: { Cookie: eventsSecondLogin.cookie },
        });
        assert.equal(unlockedOverview.status, 200);

        // Create admin user directly with password (mustChangePassword=true) -> change -> re-login
        const directUserRes = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Dojo Lead",
            email: "dojo@sambalpurwushu.org",
            roleId: viewerRole2.item.id,
            isActive: true,
            password: "DojoPass#2026",
            confirmPassword: "DojoPass#2026",
          }),
        });
        assert.equal(directUserRes.status, 201);
        const dojoFirstLogin = await loginAs(baseUrl, "dojo@sambalpurwushu.org", "DojoPass#2026");
        assert.equal(dojoFirstLogin.res.status, 200);
        assert.equal(dojoFirstLogin.user.mustChangePassword, true);
        const dojoNewPass = "DojoNewPass#2026";
        const dojoPwdChange = await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: dojoFirstLogin.cookie,
          },
          body: JSON.stringify({
            currentPassword: "DojoPass#2026",
            newPassword: dojoNewPass,
            confirmPassword: dojoNewPass,
          }),
        });
        assert.equal(dojoPwdChange.status, 200);
        const dojoLogin = await loginAs(baseUrl, "dojo@sambalpurwushu.org", dojoNewPass);
        assert.equal(dojoLogin.res.status, 200);
        assert.equal(dojoLogin.user.mustChangePassword, false);
        assert.ok(dojoLogin.user.permissions.includes("audit.view"));

        // Public login roles endpoint lists all valid DB roles dynamically & login checks optional roleId match
        const rolesListRes = await fetch(`${baseUrl}/api/auth/roles`);
        assert.equal(rolesListRes.status, 200);
        const rolesList = (await rolesListRes.json()).roles;
        assert.ok(rolesList.some((r) => r.name === "Events Coordinator"));
        assert.equal(
          rolesList.some((r) => r.slug === "super_admin"),
          false,
        );

        const wrongRoleLogin = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleId: superLogin.user.roleId,
            email: "dojo@sambalpurwushu.org",
            password: dojoNewPass,
          }),
        });
        assert.equal(wrongRoleLogin.status, 403);

        const matchingRoleLogin = await fetch(`${baseUrl}/api/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roleId: viewerRole2.item.id,
            email: "dojo@sambalpurwushu.org",
            password: dojoNewPass,
          }),
        });
        assert.equal(matchingRoleLogin.status, 200);

        // Verify permission search keywords ("media") match gallery permissions
        const permsRes = await fetch(`${baseUrl}/api/admin/permissions`, {
          headers: { Cookie: superCookie },
        });
        assert.equal(permsRes.status, 200);
        const permsList = (await permsRes.json()).items;
        assert.ok(
          permsList.some(
            (p) =>
              p.id.startsWith("gallery.") &&
              `${p.name} ${p.description}`.toLowerCase().includes("media"),
          ),
        );

        // Delegated Admin (non-Platform Admin) can assign/create regular roles EXCEPT Platform Admin
        const delegatedRole = await (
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
                email: "delegatelead@sambalpurwushu.org",
                password: "DelegateLead#2026",
                confirmPassword: "DelegateLead#2026",
              },
            }),
          })
        ).json();
        await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({
            name: "Delegate Admin",
            email: "delegate@sambalpurwushu.org",
            roleId: delegatedRole.item.id,
            isActive: true,
            password: "DelegatePass#2026",
            confirmPassword: "DelegatePass#2026",
          }),
        });
        const delegateFirstLogin = await loginAs(
          baseUrl,
          "delegate@sambalpurwushu.org",
          "DelegatePass#2026",
        );
        assert.equal(delegateFirstLogin.res.status, 200);
        const delegateNewPass = "DelegateNewPass#2026";
        await fetch(`${baseUrl}/api/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delegateFirstLogin.cookie,
          },
          body: JSON.stringify({
            currentPassword: "DelegatePass#2026",
            newPassword: delegateNewPass,
            confirmPassword: delegateNewPass,
          }),
        });
        const delegateLogin = await loginAs(
          baseUrl,
          "delegate@sambalpurwushu.org",
          delegateNewPass,
        );
        assert.equal(delegateLogin.res.status, 200);

        // Delegate can create custom role with content permissions and assign it to a new user
        const customByDelegate = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delegateLogin.cookie,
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
        assert.equal(customByDelegate.status, 201);

        // Delegate CANNOT assign Platform Admin (Super Admin) role or protected system permissions
        const assignSuperBlocked = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delegateLogin.cookie,
          },
          body: JSON.stringify({
            name: "Sneaky PA",
            email: "sneaky@sambalpurwushu.org",
            roleId: superLogin.user.roleId,
            isActive: true,
            password: "SneakyPass#2026",
            confirmPassword: "SneakyPass#2026",
          }),
        });
        assert.equal(assignSuperBlocked.status, 403);

        const protectedRoleBlocked = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delegateLogin.cookie,
          },
          body: JSON.stringify({
            name: "Illegal Escalation",
            permissions: ["dashboard.view", "roles.create"],
          }),
        });
        assert.equal(protectedRoleBlocked.status, 403);

        // Strict Hierarchy Visibility: Delegate cannot see ANY Super Admin users, roles, permissions, or audit logs
        const delegateUsersList = await (
          await fetch(`${baseUrl}/api/admin/users`, {
            headers: { Cookie: delegateLogin.cookie },
          })
        ).json();
        assert.equal(
          delegateUsersList.items.some((u) => u.isSuperAdmin),
          false,
        );
        assert.equal(
          delegateUsersList.items.some((u) => u.email === "admin@sambalpurwushu.org"),
          false,
        );

        const delegateRolesList = await (
          await fetch(`${baseUrl}/api/admin/roles`, {
            headers: { Cookie: delegateLogin.cookie },
          })
        ).json();
        assert.equal(
          delegateRolesList.items.some((r) => r.isSuperAdmin),
          false,
        );

        const inspectSuperRoleRes = await fetch(
          `${baseUrl}/api/admin/roles/${superLogin.user.roleId}`,
          { headers: { Cookie: delegateLogin.cookie } },
        );
        assert.equal(inspectSuperRoleRes.status, 403);

        const delegatePermsList = await (
          await fetch(`${baseUrl}/api/admin/permissions`, {
            headers: { Cookie: delegateLogin.cookie },
          })
        ).json();
        assert.equal(
          delegatePermsList.items.some((p) => p.roles.some((r) => r.isSuperAdmin)),
          false,
        );
        assert.equal(
          delegatePermsList.items.some((p) => p.id === "roles.create"),
          false,
        );

        // Delegated role assignment on regular permissions succeeds while preserving Super Admin, system roles, and caller's own role
        const customHelperId = (await customByDelegate.json()).item.id;
        const districtSysRole = delegateRolesList.items.find((r) => r.slug === "district_admin");
        const preservedRoleIds = [
          ...(districtSysRole ? [districtSysRole.id] : []),
          delegatedRole.item.id,
          customHelperId,
        ];
        const delegatePermAssign = await fetch(`${baseUrl}/api/admin/permissions/news.view/roles`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: delegateLogin.cookie,
          },
          body: JSON.stringify({ roleIds: preservedRoleIds }),
        });
        assert.equal(delegatePermAssign.status, 200);

        const delegateAudit = await (
          await fetch(`${baseUrl}/api/admin/audit-logs`, {
            headers: { Cookie: delegateLogin.cookie },
          })
        ).json();
        assert.equal(
          delegateAudit.items.some((e) => e.actorEmail === "admin@sambalpurwushu.org"),
          false,
        );

        // Super Admin sees complete audit log trail including permission denials and failed logins
        const superAuditAll = await (
          await fetch(`${baseUrl}/api/admin/audit-logs?limit=200`, {
            headers: { Cookie: superCookie },
          })
        ).json();
        assert.ok(superAuditAll.items.some((e) => e.action === "auth.permission_denied"));
        assert.ok(superAuditAll.items.some((e) => e.action === "auth.login_failed"));
        assert.ok(superAuditAll.items.some((e) => e.action === "permission.assigned"));
        assert.ok(superAuditAll.items.some((e) => e.action === "content.deleted"));

        // Public POST /api/enquiries validates fields, DPDP consent, & stores enquiries for Admin inbox
        const badEnquiry = await fetch(`${baseUrl}/api/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            senderName: "Aditya",
            phone: "123",
            topic: "General Enquiry",
            message: "Short",
            consentAccepted: true,
          }),
        });
        assert.equal(badEnquiry.status, 400);

        const missingConsentEnquiry = await fetch(`${baseUrl}/api/enquiries`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            senderName: "Aditya Raj",
            phone: "+91 9334121234",
            email: "aditya@gmail.com",
            topic: "General Enquiry",
            message: "Looking for Sambalpur evening Taolu training timings.",
          }),
        });
        assert.equal(missingConsentEnquiry.status, 400);

        const falseConsentEnquiry = await fetch(`${baseUrl}/api/enquiries`, {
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
        });
        assert.equal(falseConsentEnquiry.status, 400);

        const emailCountBeforeEnquiry = inviteEmails.length;
        const okEnquiry = await fetch(`${baseUrl}/api/enquiries`, {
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
        assert.equal(okEnquiry.status, 201);
        const createdEnq = await okEnquiry.json();
        assert.equal(createdEnq.emailNotified, true);
        assert.equal(inviteEmails.length, emailCountBeforeEnquiry + 1);
        const enquiryNotice = inviteEmails[inviteEmails.length - 1];
        assert.deepEqual(enquiryNotice.to, ["admin@sambalpurwushu.org"]);
        assert.equal(enquiryNotice.replyTo, "aditya@gmail.com");
        assert.equal(enquiryNotice.html.includes("<script>"), false);
        assert.equal(enquiryNotice.html.includes("&lt;script&gt;"), true);

        const adminEnqList = await (
          await fetch(`${baseUrl}/api/admin/enquiries`, { headers: { Cookie: superCookie } })
        ).json();
        assert.ok(adminEnqList.items.some((e) => e.id === createdEnq.id));

        const updatedEnq = await fetch(`${baseUrl}/api/admin/enquiries/${createdEnq.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: superCookie,
          },
          body: JSON.stringify({ status: "resolved", notes: "Called parent." }),
        });
        assert.equal(updatedEnq.status, 200);
        assert.equal((await updatedEnq.json()).item.status, "resolved");

        const deletedEnq = await fetch(`${baseUrl}/api/admin/enquiries/${createdEnq.id}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: superCookie },
        });
        assert.equal(deletedEnq.status, 200);
      }),
  );
});

test("Password recovery delivers 6-digit OTP via Resend API for any role and enforces brute-force lockout", async () => {
  resetRbacMemoryForTests();
  resetAuditMemoryForTests();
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

          // Create a custom role user (Content Editor)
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

          // Trigger Forgot Password for custom role user -> delivered via Resend REST API
          const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "editor@sambalpurwushu.org" }),
          });
          assert.equal(forgotRes.status, 200);
          assert.equal(resendRequests.length, 1);
          assert.equal(resendRequests[0].authHeader, "Bearer re_test_mock_key_only");
          assert.deepEqual(resendRequests[0].body.to, ["editor@sambalpurwushu.org"]);

          const codeMatch = resendRequests[0].body.text.match(/recovery code is:\s*(\d{6})/i);
          assert.ok(codeMatch && codeMatch[1]);
          const recoveryCode = codeMatch[1];

          // Five wrong OTP code guesses invalidate the active code completely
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

          // Previously sent valid code is now invalidated due to lockout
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

          // Request fresh OTP code via Resend and complete reset cleanly
          const secondForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "editor@sambalpurwushu.org" }),
          });
          assert.equal(secondForgot.status, 200);
          assert.equal(resendRequests.length, 2);
          const freshCode = resendRequests[1].body.text.match(/recovery code is:\s*(\d{6})/i)[1];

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

          // Custom role user can immediately sign in with recovered password and has full role permissions
          const loginAfterReset = await loginAs(baseUrl, "editor@sambalpurwushu.org", newRolePass);
          assert.equal(loginAfterReset.res.status, 200);
          assert.equal(loginAfterReset.user.mustChangePassword, false);
          assert.ok(loginAfterReset.user.permissions.includes("news.edit"));
        });
      } finally {
        globalThis.fetch = originalFetch;
      }
    },
  );
});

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
        assert.ok(visibleAdmins.some((a) => a.email === "district@sambalpurwushu.org"));
        assert.equal(
          visibleAdmins.some((a) => a.email === "it-root@sambalpurwushu.org"),
          false,
        );

        // District Admin can create a custom lower role & staff user
        const createCustomRole = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: districtLogin.cookie,
          },
          body: JSON.stringify({
            name: "Notice Coordinator",
            description: "Manages public notices and news",
            permissions: ["dashboard.view", "news.view", "news.edit", "notices.manage"],
            initialAdmin: {
              name: "Staff Coordinator",
              email: "notices-staff@sambalpurwushu.org",
              password: "StaffPass#2026",
              confirmPassword: "StaffPass#2026",
            },
          }),
        });
        assert.equal(createCustomRole.status, 201);

        // IT Super Admin sees everything including District Administrator
        const itLogin = await loginAs(baseUrl, "it-root@sambalpurwushu.org", itPass);
        assert.equal(itLogin.res.status, 200);
        assert.equal(itLogin.user.isSuperAdmin, true);
        const allRoles = (
          await (
            await fetch(`${baseUrl}/api/admin/roles`, { headers: { Cookie: itLogin.cookie } })
          ).json()
        ).items;
        assert.ok(allRoles.some((r) => r.slug === "super_admin"));
        assert.ok(allRoles.some((r) => r.slug === "district_admin"));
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
          assert.equal(itLogin.res.status, 200);
          const districtLogin = await loginAs(baseUrl, "district@sambalpurwushu.org", districtPass);
          assert.equal(districtLogin.res.status, 200);

          const roles = (
            await (
              await fetch(`${baseUrl}/api/admin/roles`, { headers: { Cookie: itLogin.cookie } })
            ).json()
          ).items;
          const districtRole = roles.find((r) => r.slug === "district_admin");
          assert.ok(districtRole);

          // Create a limited Coordinator role (has user/role/permission rights, NO content/settings/enquiries rights)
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
          const coordPayload = await coordRes.json();
          const coordRole = coordPayload.item;

          // Complete mandatory first-login password change for Coordinator
          const initCoordLogin = await loginAs(
            baseUrl,
            "coord@sambalpurwushu.org",
            "CoordInit#2026",
          );
          assert.equal(initCoordLogin.res.status, 200);
          const changePassRes = await fetch(`${baseUrl}/api/auth/change-password`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: initCoordLogin.cookie,
            },
            body: JSON.stringify({
              currentPassword: "CoordInit#2026",
              newPassword: "CoordFinal#2026",
              confirmPassword: "CoordFinal#2026",
            }),
          });
          assert.equal(changePassRes.status, 200);
          const coordLogin = await loginAs(baseUrl, "coord@sambalpurwushu.org", "CoordFinal#2026");
          assert.equal(coordLogin.res.status, 200);

          // 1) Coordinator cannot assign District Administrator (which has news.delete etc. that Coordinator lacks)
          const assignDistrictOnCreate = await fetch(`${baseUrl}/api/admin/users`, {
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
          });
          assert.equal(assignDistrictOnCreate.status, 403);

          // Create an equal lower account to test PATCH role escalation as well
          const helperUserRes = await fetch(`${baseUrl}/api/admin/users`, {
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
          });
          assert.equal(helperUserRes.status, 201);
          const helperId = (await helperUserRes.json()).item.id;

          const assignDistrictOnPatch = await fetch(`${baseUrl}/api/admin/users/${helperId}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: coordLogin.cookie,
            },
            body: JSON.stringify({ roleId: districtRole.id }),
          });
          assert.equal(assignDistrictOnPatch.status, 403);

          // 2) Coordinator cannot create a role with a permission it lacks (e.g. news.delete)
          const createRoleWithExtra = await fetch(`${baseUrl}/api/admin/roles`, {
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
          });
          assert.equal(createRoleWithExtra.status, 403);

          // 3) Non-Super Admin cannot add a permission to (or edit) its own role
          const selfRoleEdit = await fetch(`${baseUrl}/api/admin/roles/${coordRole.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "X-Requested-With": "fetch",
              Cookie: coordLogin.cookie,
            },
            body: JSON.stringify({
              permissions: [...coordRole.permissions, "news.delete"],
            }),
          });
          assert.equal(selfRoleEdit.status, 403);

          // 4) District Administrator cannot change a system role through PUT /api/admin/permissions/:key/roles
          const stripDistrictViaPerm = await fetch(
            `${baseUrl}/api/admin/permissions/news.view/roles`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: districtLogin.cookie,
              },
              body: JSON.stringify({ roleIds: [] }),
            },
          );
          assert.equal(stripDistrictViaPerm.status, 403);

          // 5) Fix 2: Coordinator cannot edit District Head's email to take over their account
          const takeoverAttempt = await fetch(
            `${baseUrl}/api/admin/users/${districtLogin.user.id}`,
            {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
                "X-Requested-With": "fetch",
                Cookie: coordLogin.cookie,
              },
              body: JSON.stringify({ email: "attacker-owned@sambalpurwushu.org" }),
            },
          );
          assert.equal(takeoverAttempt.status, 403);

          // Also verify Super Admin changing District Head email invalidates District Head session & notifies old address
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
          const oldSessionAfterEmailChange = await fetch(`${baseUrl}/api/auth/me`, {
            headers: { Cookie: districtLogin.cookie },
          });
          assert.equal(oldSessionAfterEmailChange.status, 401);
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
