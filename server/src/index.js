// @ts-check
import "dotenv/config";
import app from "./app.js";
import { ensureBootstrapped } from "./services/rbac/rbacStore.js";
import { connectDB } from "./config/db.js";
import { getMongoUri, getPort, validateStartupEnv } from "./config/env.js";
import { migrateLegacyContentCollections, warmPublicContentCache } from "./content/store.js";
import logger from "./utils/logger.js";

const port = getPort();
const envCheck = validateStartupEnv();
if (!envCheck.ok) {
  logger.error(envCheck.message);
  process.exit(1);
}

connectDB(getMongoUri())
  .then(() => Promise.all([ensureBootstrapped(), migrateLegacyContentCollections()]))
  .then(() => {
    void warmPublicContentCache().catch(() => {});
    app.listen(port, () => {
      logger.info({ port }, `Server running on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    logger.error({ reason: err.message }, "Database connection failed");
    process.exit(1);
  });
