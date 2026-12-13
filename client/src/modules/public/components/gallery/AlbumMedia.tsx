import { useRef, useState } from "react";
import type { Media } from "../../../../types";
import { MediaImage, Slot } from "../../../../shared/components/ui/MediaHelpers";
import { gridCount } from "../../../../shared/utils/routing";
import { isSafeUrl } from "../../../../shared/utils/security";

export function AlbumMedia({ media, video }: { media: Media[]; video: boolean }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const photos = media.filter((asset) => asset.kind === "photo");
  const videos = media.filter((asset) => asset.kind === "video" && isSafeUrl(asset.src));
  const step = (delta: number) =>
    setIndex((current) => (current + delta + photos.length) % photos.length);
  return (
    <div className="mt-8">
      <h2>Album media</h2>
      {photos.length ? (
        <div className="listing-grid mt-5" data-count={gridCount(photos.length)}>
          {photos.map((photo, i) => (
            <button
              key={`${photo.src}-${i}`}
              className="media-button"
              aria-label={`Enlarge image ${i + 1}: ${photo.alt}`}
              onClick={(e) => {
                opener.current = e.currentTarget;
                setIndex(i);
                dialog.current?.showModal();
              }}
            >
              <MediaImage media={photo} className="card-image" />
            </button>
          ))}
        </div>
      ) : (
        !video && (
          <div className="listing-grid mt-5">
            {[1, 2, 3].map((i) => (
              <Slot key={i} className="card-image" label="Photo slot" />
            ))}
          </div>
        )
      )}
      {!photos.length && !videos.length && (
        <p className="mt-4">No media has been published for this album.</p>
      )}
      {videos.map((file, i) => (
        <video
          key={`${file.src}-${i}`}
          className="video-layout"
          controls
          src={file.src}
          aria-label={file.alt}
        >
          <track
            default
            kind="captions"
            src={file.captions && isSafeUrl(file.captions) ? file.captions : undefined}
            srcLang="en"
            label="English"
          />
        </video>
      ))}
      {video && !videos.length && (
        <Slot className="video-layout" label="Video player · no video published" />
      )}
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label="Album image viewer"
        onClose={() => opener.current?.focus()}
        onKeyDown={(e) => {
          if (photos.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
            e.preventDefault();
            step(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {photos[index] && (
          <>
            <div className="lightbox-bar">
              <span aria-live="polite">
                {index + 1} / {photos.length}
              </span>
              <button
                className="icon"
                onClick={() => dialog.current?.close()}
                aria-label="Close image viewer"
              >
                ×
              </button>
            </div>
            <MediaImage key={photos[index].src} media={photos[index]} className="lightbox-image" />
            {photos.length > 1 && (
              <div className="lightbox-bar">
                <button className="btn outline" onClick={() => step(-1)}>
                  ← Previous
                </button>
                <button className="btn outline" onClick={() => step(1)}>
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
