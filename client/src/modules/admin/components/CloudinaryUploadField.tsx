import { useId, useState, type ChangeEvent } from "react";
import {
  uploadMediaToCloudinary,
  validateCloudinaryFile,
  type CloudinaryResourceType,
  type UploadedCloudinaryAsset,
} from "../../../services/cloudinaryService";
import { notify } from "../../../shared/notifications/notify";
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

    for (const file of files) {
      const fileError = validateCloudinaryFile(file, resourceType);
      if (fileError) {
        setError(fileError);
        setStatusLabel("");
        notify.error(fileError);
        return;
      }
    }

    setUploading(true);
    setError("");
    setProgress(0);

    const toastId = notify.loading(
      `Uploading ${files.length === 1 ? files[0].name : `${files.length} files`}…`,
      { progress: 0 },
    );
    const uploaded: UploadedCloudinaryAsset[] = [];
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const stepLabel = `Uploading ${file.name} (${i + 1}/${files.length})…`;
        setStatusLabel(stepLabel);
        const asset = await uploadMediaToCloudinary(file, {
          section,
          resourceType,
          onProgress: (pct) => {
            setProgress(pct);
            notify.update(toastId, {
              message: `${stepLabel} ${pct}%`,
              loading: true,
              progress: pct,
            });
          },
        });
        uploaded.push(asset);
      }
      if (uploaded.length > 0) {
        onUploaded(uploaded);
        const doneMsg =
          uploaded.length === 1
            ? resourceType === "video"
              ? "Video uploaded successfully."
              : "Image uploaded successfully."
            : `Uploaded ${uploaded.length} ${resourceType === "video" ? "videos" : "images"} successfully.`;
        setStatusLabel(doneMsg);
        notify.update(toastId, {
          type: "success",
          message: doneMsg,
          loading: false,
          progress: undefined,
        });
      }
    } catch (err) {
      if (uploaded.length > 0) {
        onUploaded(uploaded);
      }
      const msg = err instanceof Error ? err.message : "Upload failed.";
      setError(msg);
      setStatusLabel("");
      notify.update(toastId, {
        type: "error",
        message: msg,
        loading: false,
        progress: undefined,
      });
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
