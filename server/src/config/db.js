import mongoose from "mongoose";
import { isTestEnv } from "./env.js";

function normalizeMongoUri(uri) {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/+/, "$1/");
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function requireDb() {
  if (isDbConnected()) return;
  const err = new Error("Database is temporarily unavailable. Please try again shortly.");
  err.status = 503;
  throw err;
}

/**
 * Throws HTTP 503 when MongoDB is disconnected outside of test mode.
 */
export function assertDbOrTest() {
  if (isDbConnected()) return true;
  if (!isTestEnv()) {
    requireDb();
  }
  return false;
}

export async function connectDB(uri) {
  if (!uri) {
    console.error("Missing MONGODB_URI environment configuration.");
    throw new Error("Database connection is not configured.");
  }
  await mongoose.connect(normalizeMongoUri(uri));
  console.log(`Database connected: ${mongoose.connection.name}`);
}
