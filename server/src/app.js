import cors from "cors";
import express from "express";
import adminRouter from "./routes/admin.js";
import adminAuditRouter from "./routes/adminAudit.js";
import adminContentRouter from "./routes/adminContent.js";
import adminEnquiriesRouter from "./routes/adminEnquiries.js";
import adminPermissionsRouter from "./routes/adminPermissions.js";
import adminRolesRouter from "./routes/adminRoles.js";
import adminSettingsRouter from "./routes/adminSettings.js";
import adminUsersRouter from "./routes/adminUsers.js";
import authRouter from "./routes/auth.js";
import contentRouter from "./routes/content.js";
import enquiriesRouter from "./routes/enquiries.js";
import healthRouter from "./routes/health.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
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
  app.use("/api/admin", adminRouter);

  app.use((err, _req, res, _next) => {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({ error: status < 500 ? err.message : "Internal server error" });
  });

  return app;
}

const app = createApp();
export default app;
