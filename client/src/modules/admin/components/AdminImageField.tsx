import { getImageUrl } from "../../../services/mediaService";
import { notify } from "../../../shared/notifications/notify";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionKey } from "../../../types";
import { CloudinaryUploadField } from "./CloudinaryUploadField";

type ImagePreset = { readonly label: string; readonly value: string };

type AdminImageFieldProps = {
  inputId: string;
  section: AdminSectionKey;
  resourceType?: "image" | "video";
  label: string;
  value: string;
  altFallback: string;
  placeholder?: string;
  imagePresets: readonly ImagePreset[];
  disabled?: boolean;
  onChange: (next: string) => void;
  onSuggestThumbnail?: (posterUrl: string) => void;
};

export function AdminImageField({
  inputId,
  section,
  resourceType = "image",
  label,
  value,
  altFallback,
  placeholder,
  imagePresets,
  disabled = false,
  onChange,
  onSuggestThumbnail,
}: AdminImageFieldProps) {
  const isVideo = resourceType === "video";
  const trimmed = value.trim();
  const previewUrl = getImageUrl(value);
  const showPresets = !isVideo && section !== "members";

  return (
    <div className="admin-image-picker">
      <label htmlFor={inputId}>{label}</label>
      <CloudinaryUploadField
        section={section}
        resourceType={resourceType}
        disabled={disabled}
        onUploaded={(assets) => {
          const uploaded = assets[0];
          if (!uploaded?.url) return;
          onChange(uploaded.url);
          if (isVideo && uploaded.posterUrl) {
            onSuggestThumbnail?.(uploaded.posterUrl);
          }
        }}
      />
      {showPresets && (
        <select
          aria-label={`${label} preset`}
          value={imagePresets.some((p) => p.value === value) ? value : ""}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
        >
          <option value="">Or choose site preset / paste URL below…</option>
          {imagePresets.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
      )}
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ||
          (isVideo
            ? "https://res.cloudinary.com/.../video/upload/..."
            : section === "members"
              ? "https://res.cloudinary.com/... (upload photo above)"
              : "https://res.cloudinary.com/... or sections/arena.webp")
        }
      />
      {trimmed && isSafeUrl(previewUrl) && (
        <div className="auth-session-actions">
          {isVideo ? (
            <video
              className="cloudinary-video-preview"
              controls
              preload="metadata"
              src={previewUrl}
              aria-label={altFallback || label}
            >
              <track default kind="captions" srcLang="en" label="English" />
            </video>
          ) : (
            <img
              className="cloudinary-preview-thumb"
              src={previewUrl}
              alt={altFallback || label}
              loading="lazy"
            />
          )}
          <button
            type="button"
            className="btn outline"
            disabled={disabled}
            onClick={() => {
              onChange("");
              notify.info(isVideo ? "Video removed from record." : "Photo removed from record.");
            }}
          >
            {isVideo ? "Remove Video" : "Remove Photo"}
          </button>
        </div>
      )}
    </div>
  );
}
