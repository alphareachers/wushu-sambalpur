import crypto from "node:crypto";

const ALLOWED_SECTIONS = new Set(["news", "events", "gallery", "dojos", "members"]);
const ALLOWED_RESOURCE_TYPES = new Set(["image", "video"]);
export const ALLOWED_IMAGE_FORMATS = "jpg,jpeg,png,webp,avif";
export const ALLOWED_VIDEO_FORMATS = "mp4,webm,mov";
export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov)$/i;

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

export function validateUploadMetadata({ resourceType = "image", fileSize, fileName } = {}) {
  const normalizedType = String(resourceType).trim().toLowerCase();
  if (!ALLOWED_RESOURCE_TYPES.has(normalizedType)) {
    return "Resource type must be 'image' or 'video'.";
  }
  const maxBytes = normalizedType === "video" ? MAX_VIDEO_UPLOAD_BYTES : MAX_IMAGE_UPLOAD_BYTES;
  const maxLabel = normalizedType === "video" ? "100 MB video" : "15 MB photo";

  if (fileSize !== undefined && fileSize !== null) {
    const numericSize = Number(fileSize);
    if (!Number.isFinite(numericSize) || numericSize <= 0) {
      return "Uploaded file cannot be empty.";
    }
    if (numericSize > maxBytes) {
      return `File exceeds the ${maxLabel} upload limit.`;
    }
  }

  if (typeof fileName === "string" && fileName.trim()) {
    const extRegex = normalizedType === "video" ? VIDEO_EXT_RE : IMAGE_EXT_RE;
    if (!extRegex.test(fileName.trim())) {
      return normalizedType === "video"
        ? "Video file must be MP4, WebM, or MOV."
        : "Image file must be JPG, PNG, WebP, or AVIF.";
    }
  }

  return null;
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
    console.warn(
      "Cloudinary media upload requested while CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET is missing.",
    );
    const err = new Error("Media upload service is not configured yet.");
    err.status = 503;
    throw err;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder =
    safeSection === "gallery"
      ? `${folderPrefix}/gallery/${normalizedType === "video" ? "videos" : "images"}`
      : normalizedType === "video"
        ? `${folderPrefix}/${safeSection}/videos`
        : `${folderPrefix}/${safeSection}`;
  const allowedFormats = normalizedType === "video" ? ALLOWED_VIDEO_FORMATS : ALLOWED_IMAGE_FORMATS;
  const maxFileBytes = normalizedType === "video" ? MAX_VIDEO_UPLOAD_BYTES : MAX_IMAGE_UPLOAD_BYTES;
  const signature = signCloudinaryParams(
    { allowed_formats: allowedFormats, folder, timestamp },
    apiSecret,
  );

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    resourceType: normalizedType,
    allowedFormats,
    maxFileBytes,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${normalizedType}/upload`,
  };
}
