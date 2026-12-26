import assert from "node:assert/strict";
import test from "node:test";
import { formatSessionCookie } from "../auth/tokens.js";
import {
  getClientOrigin,
  getClientUrl,
  getCloudinaryEnv,
  getCookieSameSite,
  getEnquiryNotifyEmails,
  getPort,
  getSessionInactivityMs,
  resolveTrustProxySetting,
  validateStartupEnv,
} from "./env.js";

function withEnv(overrides, fn) {
  const previous = {};
  for (const [k, v] of Object.entries(overrides)) {
    previous[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test("validateStartupEnv enforces production vars, URL schemes, port bounds, and AUTH_SECRET length", () => {
  withEnv(
    {
      NODE_ENV: "production",
      CLIENT_URL: "",
      AUTH_SECRET: "",
      MONGODB_URI: "",
      PORT: "4000",
    },
    () => {
      const missingRes = validateStartupEnv();
      assert.equal(missingRes.ok, false);
      assert.match(missingRes.message, /CLIENT_URL, AUTH_SECRET, MONGODB_URI/);
    },
  );

  withEnv(
    {
      NODE_ENV: "production",
      CLIENT_URL: "ftp://invalid.example",
      AUTH_SECRET: "0123456789abcdef0123456789abcdef",
      MONGODB_URI: "mongodb+srv://cluster.example.net/wushu",
      PORT: "4000",
    },
    () => {
      const badClient = validateStartupEnv();
      assert.equal(badClient.ok, false);
      assert.match(badClient.message, /CLIENT_URL/);
    },
  );

  withEnv(
    {
      NODE_ENV: "development",
      AUTH_SECRET: "short-secret",
      PORT: "4000",
    },
    () => {
      const shortSecret = validateStartupEnv();
      assert.equal(shortSecret.ok, false);
      assert.match(shortSecret.message, /at least 32 characters/);
    },
  );

  withEnv(
    {
      NODE_ENV: "test",
      PORT: "99999",
    },
    () => {
      const badPort = validateStartupEnv();
      assert.equal(badPort.ok, false);
      assert.match(badPort.message, /Invalid PORT/);
    },
  );

  withEnv(
    {
      NODE_ENV: "production",
      CLIENT_URL: "https://wushu.example.org/",
      AUTH_SECRET: "0123456789abcdef0123456789abcdef",
      MONGODB_URI: "mongodb+srv://cluster.example.net/wushu",
      PORT: "4000",
    },
    () => {
      assert.deepEqual(validateStartupEnv(), { ok: true });
      assert.equal(getClientUrl(), "https://wushu.example.org");
      assert.equal(getClientOrigin(), "https://wushu.example.org");
    },
  );
});

test("env helpers normalize proxy settings, folders, recipient lists, and numeric fallbacks", () => {
  withEnv(
    {
      PORT: "bad",
      TRUST_PROXY: "true",
      SESSION_INACTIVITY_MS: "60000",
      ENQUIRY_NOTIFY_EMAIL: " Admin@One.org , , second@two.org ",
      CLOUDINARY_UPLOAD_FOLDER: "/custom folder!/sub/",
    },
    () => {
      assert.equal(getPort(), 4000);
      assert.equal(resolveTrustProxySetting(), 1);
      assert.equal(getSessionInactivityMs(), 60000);
      assert.deepEqual(getEnquiryNotifyEmails(), ["admin@one.org", "second@two.org"]);
      assert.equal(getCloudinaryEnv().folderPrefix, "customfolder/sub");
    },
  );

  withEnv({ COOKIE_SAME_SITE: "invalid" }, () => {
    const res = validateStartupEnv();
    assert.equal(res.ok, false);
    assert.match(res.message, /COOKIE_SAME_SITE/);
  });

  withEnv({ COOKIE_SAME_SITE: "none" }, () => {
    assert.equal(getCookieSameSite(), "None");
    const cookie = formatSessionCookie("tok", 300);
    assert.match(cookie, /SameSite=None/);
    assert.match(cookie, /Secure/);
  });
});
