import cors from "cors";
import express from "express";
import adminRouter from "./routes/admin.js";
import adminContentRouter from "./routes/adminContent.js";
import authRouter from "./routes/auth.js";
import contentRouter from "./routes/content.js";
import healthRouter from "./routes/health.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/health", healthRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/content", contentRouter);
  app.use("/api/admin/content", adminContentRouter);
  app.use("/api/admin", adminRouter);

  app.use((err, _req, res, _next) => {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({ error: status < 500 ? err.message : "Internal server error" });
  });

  return app;
}

const app = createApp();
export default app;
