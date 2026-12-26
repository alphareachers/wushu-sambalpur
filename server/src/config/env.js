const DEFAULT_PORT = 4000;
const DEFAULT_CLIENT_URL = "http://localhost:5174";
const DEFAULT_RESEND_FROM = "Sambalpur Wushu <onboarding@resend.dev>";
const DEFAULT_CLOUDINARY_FOLDER = "wushu-sambalpur";
const DEFAULT_SESSION_INACTIVITY_MS = 30 * 60 * 1000;
const MIN_AUTH_SECRET_LENGTH = 32;

function trimEnv(key) {
  return String(process.env[key] || "").trim();
}

export function getNodeEnv() {
  return trimEnv("NODE_ENV") || "development";
}

export function isTestEnv() {
  return getNodeEnv() === "test";
}

export function isProductionEnv() {
  return getNodeEnv() === "production";
}

export function normalizeOrigin(raw) {
  if (!raw || typeof raw !== "string") return "";
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
    return parsed.origin;
  } catch {
    return "";
  }
}

export function getPort() {
  const raw = trimEnv("PORT");
  if (!raw) return DEFAULT_PORT;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : DEFAULT_PORT;
}

export function getMongoUri() {
  return trimEnv("MONGODB_URI");
}

export function getClientUrl() {
  return (trimEnv("CLIENT_URL") || DEFAULT_CLIENT_URL).replace(/\/+$/, "");
}

export function getRawClientUrl() {
  return trimEnv("CLIENT_URL");
}

export function getClientOrigin() {
  return normalizeOrigin(getRawClientUrl());
}

export function resolveTrustProxySetting() {
  const raw = trimEnv("TRUST_PROXY");
  if (!raw || raw === "0" || raw.toLowerCase() === "false") return false;
  if (raw.toLowerCase() === "true") return 1;
  const hops = Number(raw);
  if (Number.isInteger(hops) && hops > 0) return hops;
  return raw;
}

export function getCookieSameSite() {
  const raw = trimEnv("COOKIE_SAME_SITE").toLowerCase();
  if (raw === "none") return "None";
  if (raw === "strict") return "Strict";
  return "Lax";
}

export function getAuthSecret() {
  return process.env.AUTH_SECRET || "";
}

export function getSessionInactivityMs() {
  const raw = Number(process.env.SESSION_INACTIVITY_MS);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return DEFAULT_SESSION_INACTIVITY_MS;
}

export function getGoogleClientIdEnv() {
  return trimEnv("GOOGLE_CLIENT_ID");
}

export function getSeedAdminEnv() {
  return {
    adminRole: trimEnv("ADMIN_ROLE"),
    superAdminEmail: trimEnv("SUPER_ADMIN_EMAIL").toLowerCase(),
    superAdminHash: process.env.SUPER_ADMIN_PASSWORD_HASH || "",
    superAdminName: trimEnv("SUPER_ADMIN_NAME") || "Platform IT Admin",
    adminEmail: trimEnv("ADMIN_EMAIL").toLowerCase(),
    adminHash: process.env.ADMIN_PASSWORD_HASH || "",
    adminName: trimEnv("ADMIN_NAME") || "District Administrator",
  };
}

export function getEnquiryNotifyEmails() {
  return trimEnv("ENQUIRY_NOTIFY_EMAIL")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function getResendEnv() {
  return {
    apiKey: trimEnv("RESEND_API_KEY"),
    from: trimEnv("RESEND_FROM") || trimEnv("SMTP_FROM") || DEFAULT_RESEND_FROM,
  };
}

export function getSmtpEnv() {
  const user = trimEnv("SMTP_USER");
  const rawPort = Number(trimEnv("SMTP_PORT") || 587);
  return {
    host: trimEnv("SMTP_HOST"),
    port: Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587,
    secure: trimEnv("SMTP_SECURE").toLowerCase() === "true",
    user,
    pass: process.env.SMTP_PASS || "",
    from: trimEnv("SMTP_FROM") || user,
  };
}

export function getCloudinaryEnv() {
  const rawFolder = trimEnv("CLOUDINARY_UPLOAD_FOLDER") || DEFAULT_CLOUDINARY_FOLDER;
  const folderPrefix =
    rawFolder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "") ||
    DEFAULT_CLOUDINARY_FOLDER;
  return {
    cloudName: trimEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: trimEnv("CLOUDINARY_API_KEY"),
    apiSecret: trimEnv("CLOUDINARY_API_SECRET"),
    folderPrefix,
  };
}

/**
 * Validates critical runtime environment configuration before the HTTP server starts.
 */
export function validateStartupEnv() {
  const rawPort = trimEnv("PORT");
  if (rawPort) {
    const parsed = Number(rawPort);
    if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 65535) {
      return { ok: false, message: `Invalid PORT value "${rawPort}". Expected integer 1-65535.` };
    }
  }

  if (isProductionEnv()) {
    const required = ["CLIENT_URL", "AUTH_SECRET", "MONGODB_URI"];
    const missing = required.filter((key) => !trimEnv(key));
    if (missing.length > 0) {
      return {
        ok: false,
        message: `Missing required production environment variables: ${missing.join(", ")}`,
      };
    }
    if (!getClientOrigin()) {
      return {
        ok: false,
        message: "CLIENT_URL must be a valid http(s) URL in production.",
      };
    }
    if (!/^mongodb(?:\+srv)?:\/\//i.test(getMongoUri())) {
      return {
        ok: false,
        message: "MONGODB_URI must use a valid mongodb:// or mongodb+srv:// connection string.",
      };
    }
  }

  if (!isTestEnv() && trimEnv("AUTH_SECRET").length < MIN_AUTH_SECRET_LENGTH) {
    return {
      ok: false,
      message: `AUTH_SECRET must be set to at least ${MIN_AUTH_SECRET_LENGTH} characters before starting the server.`,
    };
  }

  const rawSameSite = trimEnv("COOKIE_SAME_SITE").toLowerCase();
  if (rawSameSite && rawSameSite !== "lax" && rawSameSite !== "strict" && rawSameSite !== "none") {
    return {
      ok: false,
      message: `Invalid COOKIE_SAME_SITE value "${rawSameSite}". Expected lax, strict, or none.`,
    };
  }

  return { ok: true };
}
