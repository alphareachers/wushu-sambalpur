import cors from "cors";
import express from "express";
import healthRouter from "./routes/health.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CLIENT_URL }));
  app.use(express.json({ limit: "100kb" }));
  app.use("/api/health", healthRouter);

  app.use((err, _req, res, _next) => {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({ error: status < 500 ? err.message : "Internal server error" });
  });

  return app;
}

const app = createApp();
export default app;
