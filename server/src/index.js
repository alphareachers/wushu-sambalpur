import "dotenv/config";
import app from "./app.js";
import { ensureBootstrapped } from "./auth/rbacStore.js";
import { connectDB } from "./config/db.js";
import { migrateLegacyContentCollections, warmPublicContentCache } from "./content/store.js";

const port = process.env.PORT || 4000;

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
