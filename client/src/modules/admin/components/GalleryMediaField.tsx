import { useId, useState } from "react";
import { getImageUrl } from "../../../services/mediaService";
import type { UploadedCloudinaryAsset } from "../../../services/cloudinaryService";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionKey, GalleryMediaItem } from "../../../types";
import { CloudinaryUploadField } from "./CloudinaryUploadField";

interface GalleryMediaFieldProps {
  section: AdminSectionKey;
  label: string;
  placeholder?: string;
  albumType: "photos" | "videos";
  albumTitle: string;
  items: GalleryMediaItem[];
  saving: boolean;
  onChange: (nextItems: GalleryMediaItem[]) => void;
  onSuggestThumbnail?: (thumbUrl: string) => void;
}

export function GalleryMediaField({
  section,
  label,
  placeholder,
  albumType,
  albumTitle,
  items,
  saving,
  onChange,
  onSuggestThumbnail,
}: GalleryMediaFieldProps) {
  const manualInputId = useId();
  const [draftUrl, setDraftUrl] = useState("");
  const [draftError, setDraftError] = useState("");
  const isVideo = albumType === "videos";

  function handleUploaded(assets: UploadedCloudinaryAsset[]) {
    const next = assets.map((asset, index) => ({
      id: `cloud-${Date.now().toString(36)}-${items.length + index + 1}`,
      src: asset.url,
      alt: albumTitle || asset.name,
      kind: isVideo ? ("video" as const) : ("photo" as const),
    }));
    onChange([...items, ...next]);

    if (onSuggestThumbnail) {
      const firstThumb = isVideo ? assets[0]?.posterUrl : assets[0]?.url;
      if (firstThumb) onSuggestThumbnail(firstThumb);
    }
  }

  function handleAddManualUrl() {
    const trimmed = draftUrl.trim();
    if (!trimmed) return;
    if (!isSafeUrl(trimmed) && !/^[a-z0-9/_-]+\.[a-z0-9]+$/i.test(trimmed)) {
      setDraftError("Enter a valid https/http URL or local asset path.");
      return;
    }
    setDraftError("");
    onChange([
      ...items,
      {
        id: `manual-${Date.now().toString(36)}-${items.length + 1}`,
        src: trimmed,
        alt: albumTitle || label,
        kind: isVideo ? "video" : "photo",
      },
    ]);
    setDraftUrl("");
  }

  function handleRemove(index: number) {
    onChange(items.filter((_, idx) => idx !== index));
  }

  return (
    <div className="admin-image-picker">
      <label htmlFor={manualInputId}>{label}</label>

      <CloudinaryUploadField
        section={section}
        resourceType={isVideo ? "video" : "image"}
        multiple
        disabled={saving}
        onUploaded={handleUploaded}
      />

      <div className="cloudinary-manual-row">
        <input
          id={manualInputId}
          type="text"
          value={draftUrl}
          onChange={(e) => setDraftUrl(e.target.value)}
          placeholder={placeholder || "Or paste an https://... URL and click Add"}
        />
        <button
          type="button"
          className="btn outline"
          onClick={handleAddManualUrl}
          disabled={saving}
        >
          + Add URL
        </button>
      </div>
      {draftError && <p className="form-error form-field-error">{draftError}</p>}

      {items.length > 0 && (
        <ul className="cloudinary-media-list">
          {items.map((item, idx) => {
            const resolved = getImageUrl(item.src);
            const safePreview = item.kind === "photo" && isSafeUrl(resolved);
            return (
              <li key={item.id || `${item.src}-${idx}`} className="cloudinary-media-item">
                {safePreview ? (
                  <img
                    className="cloudinary-mini-thumb"
                    src={resolved}
                    alt={item.alt || label}
                    loading="lazy"
                  />
                ) : (
                  <span className="portal-badge">{item.kind === "video" ? "VIDEO" : "ASSET"}</span>
                )}
                <span className="cloudinary-media-src" title={item.src}>
                  {item.src}
                </span>
                <button
                  type="button"
                  className="btn outline btn-sm"
                  onClick={() => handleRemove(idx)}
                  disabled={saving}
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
