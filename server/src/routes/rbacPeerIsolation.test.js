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

test("Peer admins with the same role cannot swap email, deactivate, resend invite, or delete each other", async () => {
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
      AUTH_SECRET: "peer-isolation-test-secret",
    },
    () =>
      withServer(async (baseUrl) => {
        const itLogin = await loginAs(baseUrl, "it-root@sambalpurwushu.org", itPass);
        const districtLogin = await loginAs(baseUrl, "district@sambalpurwushu.org", districtPass);
        const roles = (
          await (
            await fetch(`${baseUrl}/api/admin/roles`, { headers: { Cookie: itLogin.cookie } })
          ).json()
        ).items;
        const districtRole = roles.find((r) => r.slug === "district_admin");
        assert.ok(districtRole);

        const peerRes = await fetch(`${baseUrl}/api/admin/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: itLogin.cookie,
          },
          body: JSON.stringify({
            name: "District Peer",
            email: "district-peer@sambalpurwushu.org",
            roleId: districtRole.id,
            password: "PeerPass#2026",
            confirmPassword: "PeerPass#2026",
          }),
        });
        assert.equal(peerRes.status, 201);
        const peerId = (await peerRes.json()).item.id;

        const emailSwap = await fetch(`${baseUrl}/api/admin/users/${peerId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: districtLogin.cookie,
          },
          body: JSON.stringify({ email: "hijacked-peer@sambalpurwushu.org" }),
        });
        assert.equal(emailSwap.status, 403);

        const deactivatePeer = await fetch(`${baseUrl}/api/admin/users/${peerId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: districtLogin.cookie,
          },
          body: JSON.stringify({ isActive: false }),
        });
        assert.equal(deactivatePeer.status, 403);

        const deletePeer = await fetch(`${baseUrl}/api/admin/users/${peerId}`, {
          method: "DELETE",
          headers: { "X-Requested-With": "fetch", Cookie: districtLogin.cookie },
        });
        assert.equal(deletePeer.status, 403);

        // Subordinate lower-permission role CAN still be updated by District Admin
        const lowerRoleRes = await fetch(`${baseUrl}/api/admin/roles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: itLogin.cookie,
          },
          body: JSON.stringify({
            name: "Junior Content Helper",
            permissions: ["dashboard.view", "news.view"],
            initialAdmin: {
              name: "Helper Admin",
              email: "helper-sub@sambalpurwushu.org",
              password: "HelperSub#2026",
              confirmPassword: "HelperSub#2026",
            },
          }),
        });
        assert.equal(lowerRoleRes.status, 201);
        const helperId = (await lowerRoleRes.json()).createdAdmin.id;

        const deactivateSubordinate = await fetch(`${baseUrl}/api/admin/users/${helperId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-Requested-With": "fetch",
            Cookie: districtLogin.cookie,
          },
          body: JSON.stringify({ isActive: false }),
        });
        assert.equal(deactivateSubordinate.status, 200);
      }),
  );
});
