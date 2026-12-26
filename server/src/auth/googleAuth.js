import { OAuth2Client } from "google-auth-library";
import { getGoogleClientIdEnv } from "../config/env.js";

let testVerifier = null;
let cachedClient = null;
let cachedClientId = "";

export function setGoogleVerifierForTests(fn) {
  testVerifier = typeof fn === "function" ? fn : null;
}

export function getGoogleClientId() {
  return getGoogleClientIdEnv();
}

function getOAuthClient(clientId) {
  if (!cachedClient || cachedClientId !== clientId) {
    cachedClient = new OAuth2Client(clientId);
    cachedClientId = clientId;
  }
  return cachedClient;
}

export async function verifyGoogleIdToken(idToken) {
  const clientId = getGoogleClientId();
  if (!clientId) {
    const err = new Error("Google Sign-In is not configured on the server.");
    err.status = 503;
    throw err;
  }
  if (!idToken || typeof idToken !== "string" || idToken.length > 8000) {
    return { ok: false, error: "Invalid Google credential token." };
  }

  try {
    const payload = testVerifier
      ? await testVerifier(idToken, clientId)
      : (
          await getOAuthClient(clientId).verifyIdToken({ idToken, audience: clientId })
        ).getPayload();

    const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
    if (!payload || !email || payload.email_verified !== true) {
      return { ok: false, error: "Google account email must be verified." };
    }
    return {
      ok: true,
      email,
      name: typeof payload.name === "string" ? payload.name.trim() : "",
      sub: typeof payload.sub === "string" ? payload.sub : "",
    };
  } catch {
    return { ok: false, error: "Google sign-in verification failed. Please try again." };
  }
}
