import mongoose from "mongoose";

function normalizeMongoUri(uri) {
  return uri.replace(/^(mongodb(?:\+srv)?:\/\/[^/]+)\/+/, "$1/");
}

export async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGODB_URI is missing. Check server/.env");
  }
  await mongoose.connect(normalizeMongoUri(uri));
  console.log(`Database connected: ${mongoose.connection.name}`);
}
