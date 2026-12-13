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
