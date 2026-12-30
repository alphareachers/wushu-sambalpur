import { useId, useState } from "react";
import { getImageUrl } from "../../../services/mediaService";
import type { UploadedCloudinaryAsset } from "../../../services/cloudinaryService";
import { notify } from "../../../shared/notifications/notify";
import { isSafeUrl } from "../../../shared/utils/security";
import type { AdminSectionKey, GalleryMediaItem } from "../../../types";
import { CloudinaryUploadField } from "./CloudinaryUploadField";

interface GalleryMediaFieldProps {
  section: AdminSectionKey;
  label: string;
  placeholder?: string;
  albumTitle: string;
  items: GalleryMediaItem[];
  canUploadPhotos?: boolean;
  canUploadVideos?: boolean;
  saving: boolean;
  onChange: (nextItems: GalleryMediaItem[]) => void;
  onSuggestThumbnail?: (thumbUrl: string) => void;
}

function isVideoAssetUrl(url: string): boolean {
  return url.includes("/video/upload/") || /\.(mp4|webm|mov)(?:$|\?)/i.test(url);
}

export function GalleryMediaField({
  section,
  label,
  placeholder,
  albumTitle,
  items,
  canUploadPhotos = true,
  canUploadVideos = true,
  saving,
  onChange,
  onSuggestThumbnail,
}: GalleryMediaFieldProps) {
  const manualInputId = useId();
  const [draftUrl, setDraftUrl] = useState("");
  const [draftError, setDraftError] = useState("");

  function handleUploaded(assets: UploadedCloudinaryAsset[]) {
    const next = assets.map((asset, index) => ({
      id: `cloud-${Date.now().toString(36)}-${items.length + index + 1}`,
      src: asset.url,
      alt: albumTitle || asset.name,
      kind: asset.resourceType === "video" ? ("video" as const) : ("photo" as const),
    }));
    onChange([...items, ...next]);

    if (onSuggestThumbnail) {
      const firstThumb =
        assets[0]?.resourceType === "video" ? assets[0]?.posterUrl : assets[0]?.url;
      if (firstThumb) onSuggestThumbnail(firstThumb);
    }
  }

  function handleAddManualUrl() {
    const trimmed = draftUrl.trim();
    if (!trimmed) return;
    if (!isSafeUrl(trimmed) && !/^[a-z0-9/_-]+\.[a-z0-9]+$/i.test(trimmed)) {
      const msg = "Enter a valid https/http URL or local asset path.";
      setDraftError(msg);
      notify.warning(msg);
      return;
    }
    setDraftError("");
    const kind = isVideoAssetUrl(trimmed) ? "video" : "photo";
    onChange([
      ...items,
      {
        id: `manual-${Date.now().toString(36)}-${items.length + 1}`,
        src: trimmed,
        alt: albumTitle || label,
        kind,
      },
    ]);
    setDraftUrl("");
    notify.success(`Added ${kind === "video" ? "video" : "photo"} link to album.`);
  }

  function handleRemove(index: number) {
    const target = items[index];
    onChange(items.filter((_, idx) => idx !== index));
    notify.info(
      target?.kind === "video" ? "Video removed from album." : "Photo removed from album.",
    );
  }

  return (
    <div className="admin-image-picker">
      <label htmlFor={manualInputId}>{label}</label>

      {canUploadPhotos && (
        <CloudinaryUploadField
          section={section}
          resourceType="image"
          multiple
          disabled={saving}
          onUploaded={handleUploaded}
        />
      )}

      {canUploadVideos && (
        <CloudinaryUploadField
          section={section}
          resourceType="video"
          multiple
          disabled={saving}
          onUploaded={handleUploaded}
        />
      )}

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
