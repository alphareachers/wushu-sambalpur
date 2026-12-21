import { useId, useState, type ChangeEvent } from "react";
import {
  uploadMediaToCloudinary,
  type CloudinaryResourceType,
  type UploadedCloudinaryAsset,
} from "../../../services/cloudinaryService";
import type { AdminSectionKey } from "../../../types";

interface CloudinaryUploadFieldProps {
  section: AdminSectionKey;
  resourceType: CloudinaryResourceType;
  multiple?: boolean;
  disabled?: boolean;
  onUploaded: (assets: UploadedCloudinaryAsset[]) => void;
}

export function CloudinaryUploadField({
  section,
  resourceType,
  multiple = false,
  disabled = false,
  onUploaded,
}: CloudinaryUploadFieldProps) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState("");
  const [error, setError] = useState("");

  const accept =
    resourceType === "video"
      ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
      : "image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif";

  const buttonText =
    resourceType === "video"
      ? multiple
        ? "Upload Videos (Cloudinary)"
        : "Upload Video (Cloudinary)"
      : multiple
        ? "Upload Photos (Cloudinary)"
        : "Upload Photo (Cloudinary)";

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setProgress(0);

    const uploaded: UploadedCloudinaryAsset[] = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        setStatusLabel(`Uploading ${file.name} (${i + 1}/${files.length})…`);
        const asset = await uploadMediaToCloudinary(file, {
          section,
          resourceType,
          onProgress: (pct) => setProgress(pct),
        });
        uploaded.push(asset);
      }
      if (uploaded.length > 0) {
        onUploaded(uploaded);
        setStatusLabel(
          `Uploaded ${uploaded.length} ${uploaded.length === 1 ? "file" : "files"} to Cloudinary.`,
        );
      }
    } catch (err) {
      if (uploaded.length > 0) {
        onUploaded(uploaded);
      }
      setError(err instanceof Error ? err.message : "Upload failed.");
      setStatusLabel("");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="cloudinary-upload-box">
      <div className="cloudinary-upload-actions">
        <label
          htmlFor={inputId}
          className={`btn outline cloudinary-upload-btn${uploading || disabled ? " is-disabled" : ""}`}
        >
          {uploading ? `Uploading ${progress}%…` : buttonText}
        </label>
        <input
          id={inputId}
          className="sr-only-file"
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={uploading || disabled}
          onChange={handleFileChange}
        />
        <span className="cloudinary-upload-hint">
          {resourceType === "video"
            ? "MP4 / WebM / MOV up to 100 MB"
            : "JPG / PNG / WebP up to 15 MB"}
        </span>
      </div>

      {uploading && (
        <div className="cloudinary-progress-track" aria-label="Upload progress">
          <div className="cloudinary-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      )}

      {statusLabel && !error && <p className="form-valid cloudinary-upload-msg">{statusLabel}</p>}
      {error && (
        <p role="alert" className="form-error cloudinary-upload-msg">
          {error}
        </p>
      )}
    </div>
  );
}
