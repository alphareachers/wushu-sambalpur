import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../app.js";
import { disconnectMongoForTest, registerMongoTestHooks } from "../test/mongoTestServer.js";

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

test("GET /api/health returns status ok and disconnected db without Atlas", async () => {
  await disconnectMongoForTest();
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: "ok", db: "disconnected" });
  });
});

test("server enforces CORS origin and 100kb JSON payload limit", async () => {
  const prevOrigin = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "http://localhost:5174";
  try {
    await withServer(async (baseUrl) => {
      const corsRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: "http://localhost:5174" },
      });
      assert.equal(corsRes.headers.get("access-control-allow-origin"), "http://localhost:5174");

      const limitRes = await fetch(`${baseUrl}/api/health`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: "x".repeat(120 * 1024) }),
      });
      assert.equal(limitRes.status, 413);
    });
  } finally {
    if (prevOrigin === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = prevOrigin;
    }
  }
});
