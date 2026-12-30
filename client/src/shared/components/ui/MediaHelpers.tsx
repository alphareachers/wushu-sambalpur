import { useState } from "react";
import type { Media } from "../../../types";
import { isSafeUrl } from "../../utils/security";
import { OutlineIcon } from "./Icon";

export function Slot({
  label,
  className = "",
  kind,
}: {
  label: string;
  className?: string;
  kind?: string;
}) {
  return (
    <div className={`content-slot ${className}`}>
      <OutlineIcon kind={kind} />
      <span>{label}</span>
    </div>
  );
}

export function Empty({ children }: { children: string }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <OutlineIcon kind="record" />
      </span>
      <strong>{children}</strong>
    </div>
  );
}

export function MediaImage({ media, className = "" }: { media: Media; className?: string }) {
  const [failed, setFailed] = useState(false);
  const safe = isSafeUrl(media.src);
  return failed || !safe ? (
    <Slot className={className} label="Image unavailable" />
  ) : (
    <img
      className={className}
      src={media.src}
      alt={media.alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export function MediaVideo({
  media,
  poster,
  className = "",
  preload = "metadata",
}: {
  media: Media;
  poster?: string;
  className?: string;
  preload?: "none" | "metadata" | "auto";
}) {
  if (!isSafeUrl(media.src)) {
    return <Slot className={className} label="Video unavailable" />;
  }
  const safePoster = poster && isSafeUrl(poster) ? poster : undefined;
  const safeCaptions = media.captions && isSafeUrl(media.captions) ? media.captions : undefined;
  return (
    <video
      className={className}
      controls
      preload={preload}
      poster={safePoster}
      src={media.src}
      aria-label={media.alt}
    >
      <track default kind="captions" src={safeCaptions} srcLang="en" label="English" />
    </video>
  );
}
