import mongoose from "mongoose";

function normalizeMongoUri(uri) {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/+/, "$1/");
}

export async function connectDB(uri) {
  if (!uri) {
    console.error("Missing MONGODB_URI environment configuration.");
    throw new Error("Database connection is not configured.");
  }
  await mongoose.connect(normalizeMongoUri(uri));
  console.log(`Database connected: ${mongoose.connection.name}`);
}
