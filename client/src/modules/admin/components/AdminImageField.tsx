import { getImageUrl } from "../../../services/mediaService";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionKey } from "../../../types";
import { CloudinaryUploadField } from "./CloudinaryUploadField";

type ImagePreset = { readonly label: string; readonly value: string };

type AdminImageFieldProps = {
  inputId: string;
  section: AdminSectionKey;
  label: string;
  value: string;
  altFallback: string;
  imagePresets: readonly ImagePreset[];
  disabled?: boolean;
  onChange: (next: string) => void;
};

export function AdminImageField({
  inputId,
  section,
  label,
  value,
  altFallback,
  imagePresets,
  disabled = false,
  onChange,
}: AdminImageFieldProps) {
  const trimmed = value.trim();
  const previewUrl = getImageUrl(value);
  const showPresets = section !== "members";

  return (
    <div className="admin-image-picker">
      <label htmlFor={inputId}>{label}</label>
      <CloudinaryUploadField
        section={section}
        resourceType="image"
        disabled={disabled}
        onUploaded={(assets) => {
          if (assets[0]?.url) onChange(assets[0].url);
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
          section === "members"
            ? "https://res.cloudinary.com/... (upload photo above)"
            : "https://res.cloudinary.com/... or sections/arena.webp"
        }
      />
      {trimmed && isSafeUrl(previewUrl) && (
        <div className="auth-session-actions">
          <img
            className="cloudinary-preview-thumb"
            src={previewUrl}
            alt={altFallback || label}
            loading="lazy"
          />
          <button
            type="button"
            className="btn outline"
            disabled={disabled}
            onClick={() => onChange("")}
          >
            Remove Photo
          </button>
        </div>
      )}
    </div>
  );
}
