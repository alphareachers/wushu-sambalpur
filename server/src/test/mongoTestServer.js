import path from "node:path";
import { after, before, beforeEach } from "node:test";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { resetRbacMemoryForTests } from "../auth/rbacStore.js";
import { clearRevokedSessionsForTests } from "../auth/tokens.js";
import { resetEnquiriesForTests } from "../content/enquiryStore.js";
import { resetSiteSettingsMemoryForTests } from "../content/siteSettingsStore.js";
import { resetMemoryStoreForTests } from "../content/store.js";

const BINARY_CACHE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../node_modules/.cache/mongodb-binaries",
);

let ownedServer = null;
let activeUri = "";

export async function startMongoTestServer() {
  const dbName = `wushu_test_${process.pid}`;
  if (!activeUri) {
    if (process.env.TEST_MONGO_URI) {
      activeUri = process.env.TEST_MONGO_URI;
    } else {
      ownedServer = await MongoMemoryServer.create({
        binary: { downloadDir: BINARY_CACHE_DIR },
      });
      activeUri = ownedServer.getUri();
    }
  }
  if (mongoose.connection.readyState !== 1) {
    await mongoose.connect(activeUri, { dbName });
  }
  return activeUri;
}

export async function clearMongoCollections() {
  if (mongoose.connection.readyState !== 1) {
    await startMongoTestServer();
  }
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
  resetMemoryStoreForTests();
  resetRbacMemoryForTests();
  resetEnquiriesForTests();
  resetSiteSettingsMemoryForTests();
  clearRevokedSessionsForTests();
}

export async function disconnectMongoForTest() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function stopMongoTestServer() {
  await disconnectMongoForTest();
  if (ownedServer) {
    await ownedServer.stop();
    ownedServer = null;
  }
  activeUri = "";
}

/**
 * Registers `before`, `beforeEach`, and `after` hooks so every test in a file
 * runs against a clean real MongoDB database.
 */
export function registerMongoTestHooks({ timeoutMs = 120000 } = {}) {
  before(
    async () => {
      await startMongoTestServer();
    },
    { timeout: timeoutMs },
  );

  beforeEach(async () => {
    await clearMongoCollections();
  });

  after(async () => {
    await stopMongoTestServer();
  });
}
