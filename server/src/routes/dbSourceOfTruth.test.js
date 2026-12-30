import assert from "node:assert/strict";
import test from "node:test";
import { listAuditLogs } from "../auth/auditLogger.js";
import { listAdmins, listRoles, mergeSystemRolePermissions } from "../services/rbac/rbacStore.js";
import {
  isSessionRevoked,
  registerActiveSession,
  validateAndTouchSession,
} from "../auth/tokens.js";
import { disconnectMongoForTest, registerMongoTestHooks } from "../test/mongoTestServer.js";

registerMongoTestHooks();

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

test("rbacStore, tokens, and auditLogger fail with 503 when MongoDB is disconnected outside NODE_ENV=test", async () => {
  await disconnectMongoForTest();
  await withEnv({ NODE_ENV: "production" }, async () => {
    await assert.rejects(
      () => listAdmins(),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () => listRoles(),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () => listAuditLogs(),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () => registerActiveSession("sid-1", "admin-1", Math.floor(Date.now() / 1000) + 60),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () =>
        validateAndTouchSession({
          sid: "sid-1",
          sub: "admin-1",
          iatMs: Date.now(),
          exp: Math.floor(Date.now() / 1000) + 60,
        }),
      (err) => err instanceof Error && err.status === 503,
    );
    await assert.rejects(
      () => isSessionRevoked("sid-1"),
      (err) => err instanceof Error && err.status === 503,
    );
  });
});

test("mergeSystemRolePermissions preserves District Administrator customizations and only adds new permissions to Super Admin", () => {
  const customDistrictPerms = ["dashboard.view", "news.view"];
  const districtResult = mergeSystemRolePermissions(
    customDistrictPerms,
    ["dashboard.view", "news.view", "events.view"],
    false,
  );
  assert.deepEqual(districtResult, ["dashboard.view", "news.view"]);

  const superResult = mergeSystemRolePermissions(
    ["dashboard.view", "news.view"],
    ["dashboard.view", "news.view", "notices.manage"],
    true,
  );
  assert.deepEqual(superResult, ["dashboard.view", "news.view", "notices.manage"]);
});
