import cors from "cors";
import express from "express";
import helmet from "helmet";
import adminRouter from "./routes/admin.js";
import adminAuditRouter from "./routes/adminAudit.js";
import adminContentRouter from "./routes/adminContent.js";
import adminEnquiriesRouter from "./routes/adminEnquiries.js";
import adminMediaRouter from "./routes/adminMedia.js";
import adminPermissionsRouter from "./routes/adminPermissions.js";
import adminRolesRouter from "./routes/adminRoles.js";
import adminSettingsRouter from "./routes/adminSettings.js";
import adminUsersRouter from "./routes/adminUsers.js";
import authRouter from "./routes/auth.js";
import contentRouter from "./routes/content.js";
import enquiriesRouter from "./routes/enquiries.js";
import healthRouter from "./routes/health.js";

const CSRF_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizeOrigin(raw) {
  if (!raw || typeof raw !== "string") return "";
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return "";
  }
}

function enforceCsrfProtection(req, res, next) {
  if (!CSRF_METHODS.has(req.method)) {
    next();
    return;
  }
  const requestOrigin = req.get("origin");
  if (requestOrigin) {
    const allowedOrigin = normalizeOrigin(process.env.CLIENT_URL);
    if (!allowedOrigin || normalizeOrigin(requestOrigin) !== allowedOrigin) {
      res.status(403).json({ error: "Cross-origin state-changing request rejected." });
      return;
    }
  }
  if (req.get("x-requested-with") !== "fetch") {
    res.status(403).json({ error: "Missing required CSRF header (X-Requested-With: fetch)." });
    return;
  }
  next();
}

function resolveTrustProxySetting() {
  const raw = String(process.env.TRUST_PROXY || "").trim();
  if (!raw || raw === "0" || raw.toLowerCase() === "false") return false;
  if (raw.toLowerCase() === "true") return 1;
  const hops = Number(raw);
  if (Number.isInteger(hops) && hops > 0) return hops;
  return raw;
}

export function createApp() {
  const app = express();

  const trustProxy = resolveTrustProxySetting();
  if (trustProxy !== false) {
    app.set("trust proxy", trustProxy);
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
          styleSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://fonts.googleapis.com",
            "https://accounts.google.com/gsi/style",
          ],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:", "https:"],
          mediaSrc: ["'self'", "https:"],
          frameSrc: [
            "'self'",
            "https://maps.google.com",
            "https://www.google.com",
            "https://accounts.google.com",
          ],
          connectSrc: ["'self'", "https:"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api/auth/logout", enforceCsrfProtection);
  app.use("/api/auth/change-password", enforceCsrfProtection);
  app.use("/api/auth/google", enforceCsrfProtection);
  app.use("/api/admin", enforceCsrfProtection);

  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/content", contentRouter);
  app.use("/api/enquiries", enquiriesRouter);
  app.use("/api/admin/content", adminContentRouter);
  app.use("/api/admin/users", adminUsersRouter);
  app.use("/api/admin/roles", adminRolesRouter);
  app.use("/api/admin/permissions", adminPermissionsRouter);
  app.use("/api/admin/audit-logs", adminAuditRouter);
  app.use("/api/admin/settings", adminSettingsRouter);
  app.use("/api/admin/enquiries", adminEnquiriesRouter);
  app.use("/api/admin/media", adminMediaRouter);
  app.use("/api/admin", adminRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  app.use((err, _req, res, _next) => {
    if (err && typeof err === "object" && "code" in err && err.code === 11000) {
      res.status(409).json({ error: "A record with these unique details already exists." });
      return;
    }
    if (err instanceof Error && err.name === "ValidationError") {
      res.status(400).json({ error: "Please check the submitted fields and try again." });
      return;
    }
    if (err instanceof Error && err.name === "CastError") {
      res.status(400).json({ error: "Invalid record identifier." });
      return;
    }
    const status = typeof err?.status === "number" ? err.status : 500;
    const safeMessage =
      status < 500
        ? err.message
        : status === 503
          ? err.message || "Service temporarily unavailable"
          : "Internal server error";
    res.status(status).json({ error: safeMessage });
  });

  return app;
}

const app = createApp();
export default app;
