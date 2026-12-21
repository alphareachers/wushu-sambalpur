import crypto from "node:crypto";

const ALLOWED_SECTIONS = new Set(["news", "events", "gallery", "dojos"]);
const ALLOWED_RESOURCE_TYPES = new Set(["image", "video"]);

export function getCloudinaryConfig() {
  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || "").trim();
  const apiKey = String(process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = String(process.env.CLOUDINARY_API_SECRET || "").trim();
  const rawFolder = String(process.env.CLOUDINARY_UPLOAD_FOLDER || "wushu-sambalpur").trim();
  const folderPrefix =
    rawFolder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "") || "wushu-sambalpur";

  return { cloudName, apiKey, apiSecret, folderPrefix };
}

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return Boolean(cloudName && apiKey && apiSecret);
}

export function signCloudinaryParams(params, apiSecret) {
  const ordered = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== "")
    .toSorted()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(`${ordered}${apiSecret}`).digest("hex");
}

export function buildSignedUploadPayload({ section = "gallery", resourceType = "image" }) {
  const normalizedType = String(resourceType).trim().toLowerCase();
  if (!ALLOWED_RESOURCE_TYPES.has(normalizedType)) {
    throw new Error("Resource type must be 'image' or 'video'.");
  }

  const normalizedSection = String(section).trim().toLowerCase();
  const safeSection = ALLOWED_SECTIONS.has(normalizedSection) ? normalizedSection : "general";

  const { cloudName, apiKey, apiSecret, folderPrefix } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      "Cloudinary upload is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.",
    );
    err.status = 503;
    throw err;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `${folderPrefix}/${safeSection}`;
  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    resourceType: normalizedType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${normalizedType}/upload`,
  };
}
