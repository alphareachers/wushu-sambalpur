import { env } from "../config/env";
import { isSafeUrl } from "../shared/utils/security";
import type { AdminSectionKey } from "../types";

export type CloudinaryResourceType = "image" | "video";

export interface CloudinarySignPayload {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: CloudinaryResourceType;
  allowedFormats?: string;
  maxFileBytes?: number;
  uploadUrl: string;
}

export interface UploadedCloudinaryAsset {
  url: string;
  posterUrl?: string;
  name: string;
  resourceType: CloudinaryResourceType;
}

const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov)$/i;

export const MAX_IMAGE_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_BYTES = 100 * 1024 * 1024;

export function validateCloudinaryFile(
  file: Pick<File, "name" | "size" | "type">,
  resourceType: CloudinaryResourceType,
): string | null {
  if (!file || !file.name) return "Please select a valid file.";
  if (file.size <= 0) return `"${file.name}" is empty.`;

  if (resourceType === "image") {
    const validType = IMAGE_MIME_TYPES.has(file.type) || IMAGE_EXT_RE.test(file.name);
    if (!validType) {
      return `"${file.name}" must be a JPG, PNG, WebP, or AVIF image.`;
    }
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return `"${file.name}" exceeds the 15 MB photo upload limit.`;
    }
    return null;
  }

  const validVideo = VIDEO_MIME_TYPES.has(file.type) || VIDEO_EXT_RE.test(file.name);
  if (!validVideo) {
    return `"${file.name}" must be an MP4, WebM, or MOV video.`;
  }
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
    return `"${file.name}" exceeds the 100 MB video upload limit.`;
  }
  return null;
}

export function deriveVideoPosterUrl(videoUrl: string): string {
  const clean = videoUrl.trim();
  if (!clean.includes("/video/upload/")) return "";
  return clean.replace(/\.[a-z0-9]+(?:\?.*)?$/i, ".jpg");
}

export async function requestCloudinarySignature(
  section: AdminSectionKey,
  resourceType: CloudinaryResourceType,
  meta?: { fileSize?: number; fileName?: string },
): Promise<CloudinarySignPayload> {
  const response = await fetch(`${env.apiBaseUrl}/admin/media/sign`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "fetch",
    },
    body: JSON.stringify({
      section,
      resourceType,
      ...(meta?.fileSize !== undefined ? { fileSize: meta.fileSize } : {}),
      ...(meta?.fileName ? { fileName: meta.fileName } : {}),
    }),
  });
  const body = (await response.json().catch(() => ({}))) as Partial<CloudinarySignPayload> & {
    error?: string;
  };
  if (!response.ok || !body.uploadUrl || !body.signature || !body.apiKey) {
    throw new Error(body.error || "Unable to authorize Cloudinary upload.");
  }
  return body as CloudinarySignPayload;
}

function postFormDataWithProgress(
  uploadUrl: string,
  formData: FormData,
  onProgress?: (percent: number) => void,
): Promise<{ secure_url?: string; error?: { message?: string } }> {
  if (typeof XMLHttpRequest === "undefined") {
    return fetch(uploadUrl, { method: "POST", body: formData }).then((res) =>
      res.json(),
    ) as Promise<{ secure_url?: string; error?: { message?: string } }>;
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as {
          secure_url?: string;
          error?: { message?: string };
        };
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.error?.message || `Cloudinary upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error("Invalid response received from Cloudinary."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading to Cloudinary."));
    xhr.send(formData);
  });
}

export async function uploadMediaToCloudinary(
  file: File,
  options: {
    section: AdminSectionKey;
    resourceType: CloudinaryResourceType;
    onProgress?: (percent: number) => void;
  },
): Promise<UploadedCloudinaryAsset> {
  const fileError = validateCloudinaryFile(file, options.resourceType);
  if (fileError) {
    throw new Error(fileError);
  }

  const signed = await requestCloudinarySignature(options.section, options.resourceType, {
    fileSize: file.size,
    fileName: file.name,
  });
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("timestamp", String(signed.timestamp));
  formData.append("signature", signed.signature);
  formData.append("folder", signed.folder);
  if (signed.allowedFormats) {
    formData.append("allowed_formats", signed.allowedFormats);
  }

  const result = await postFormDataWithProgress(signed.uploadUrl, formData, options.onProgress);
  const secureUrl = typeof result.secure_url === "string" ? result.secure_url.trim() : "";
  if (!secureUrl || !isSafeUrl(secureUrl)) {
    throw new Error(result.error?.message || "Cloudinary did not return a valid asset URL.");
  }

  const posterUrl = options.resourceType === "video" ? deriveVideoPosterUrl(secureUrl) : undefined;
  return {
    url: secureUrl,
    posterUrl: posterUrl || undefined,
    name: file.name,
    resourceType: options.resourceType,
  };
}
