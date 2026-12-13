import assert from "node:assert/strict";
import http from "node:http";
import { Readable, Writable } from "node:stream";
import test from "node:test";
import { createApp } from "../app.js";

function invokeApp(app, { method = "GET", url = "/", headers = {}, body = "" } = {}) {
  return new Promise((resolve, reject) => {
    const normalizedHeaders = {};
    for (const [key, value] of Object.entries(headers)) {
      normalizedHeaders[key.toLowerCase()] = value;
    }
    if (body && !normalizedHeaders["content-length"]) {
      normalizedHeaders["content-length"] = String(Buffer.byteLength(body));
    }

    const req = Object.assign(Readable.from(body ? [Buffer.from(body)] : []), {
      method,
      url,
      headers: normalizedHeaders,
      httpVersion: "1.1",
      httpVersionMajor: 1,
      httpVersionMinor: 1,
      socket: { remoteAddress: "127.0.0.1", destroy() {} },
    });

    const res = new http.ServerResponse(req);
    const chunks = [];
    const sink = new Writable({
      write(chunk, _enc, cb) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        cb();
      },
    });
    Object.assign(sink, { writable: true, destroy() {}, on: sink.on.bind(sink) });
    res.assignSocket(sink);

    res.on("finish", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      const headerEnd = raw.indexOf("\r\n\r\n");
      const rawBody = headerEnd >= 0 ? raw.slice(headerEnd + 4) : raw;
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        body: rawBody,
      });
    });
    res.on("error", reject);

    app(req, res);
  });
}

test("GET /api/health returns status ok and disconnected db without Atlas", async () => {
  const app = createApp();
  const res = await invokeApp(app, { method: "GET", url: "/api/health" });
  assert.equal(res.status, 200);
  assert.deepEqual(JSON.parse(res.body), { status: "ok", db: "disconnected" });
});

test("server enforces CORS origin and 100kb JSON payload limit", async () => {
  const prevOrigin = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "http://localhost:5174";
  try {
    const app = createApp();
    const corsRes = await invokeApp(app, {
      method: "GET",
      url: "/api/health",
      headers: { Origin: "http://localhost:5174" },
    });
    assert.equal(corsRes.headers["access-control-allow-origin"], "http://localhost:5174");

    const oversized = JSON.stringify({ data: "x".repeat(120 * 1024) });
    const limitRes = await invokeApp(app, {
      method: "POST",
      url: "/api/health",
      headers: { "Content-Type": "application/json" },
      body: oversized,
    });
    assert.equal(limitRes.status, 413);
  } finally {
    if (prevOrigin === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = prevOrigin;
    }
  }
});
