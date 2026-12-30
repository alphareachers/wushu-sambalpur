// @ts-check
import mongoose from "mongoose";
import logger from "../utils/logger.js";

function normalizeMongoUri(uri) {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/+/, "$1/");
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Throws HTTP 503 whenever MongoDB is disconnected.
 */
export function requireDb() {
  if (isDbConnected()) return;
  /** @type {Error & { status?: number }} */
  const err = new Error("Database is temporarily unavailable. Please try again shortly.");
  err.status = 503;
  throw err;
}

export async function connectDB(uri) {
  if (!uri) {
    logger.error("Missing MONGODB_URI environment configuration.");
    throw new Error("Database connection is not configured.");
  }
  await mongoose.connect(normalizeMongoUri(uri));
  logger.info({ dbName: mongoose.connection.name }, "Database connected");
}
