import "dotenv/config";
import app from "./app.js";
import { ensureBootstrapped } from "./auth/rbacStore.js";
import { connectDB } from "./config/db.js";
import { migrateLegacyContentCollections, warmPublicContentCache } from "./content/store.js";

const port = process.env.PORT || 4000;

if (process.env.NODE_ENV === "production") {
  const requiredEnv = ["CLIENT_URL", "AUTH_SECRET", "MONGODB_URI"];
  const missing = requiredEnv.filter((key) => !String(process.env[key] || "").trim());
  if (missing.length > 0) {
    console.error(`Missing required production environment variables: ${missing.join(", ")}`);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== "test") {
  const authSecret = String(process.env.AUTH_SECRET || "").trim();
  if (authSecret.length < 32) {
    console.error("AUTH_SECRET must be set to at least 32 characters before starting the server.");
    process.exit(1);
  }
}

connectDB(process.env.MONGODB_URI)
  .then(() => Promise.all([ensureBootstrapped(), migrateLegacyContentCollections()]))
  .then(() => {
    void warmPublicContentCache().catch(() => {});
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err.message);
    process.exit(1);
  });
