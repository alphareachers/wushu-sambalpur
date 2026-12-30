import { useEffect, useRef } from "react";
import type { ContentArea, ContentRecord } from "../../../types";
import { formatRecordDate } from "../../utils/dates";
import { isSafeUrl } from "../../utils/security";
import { OutlineIcon } from "../ui/Icon";
import { MediaImage, MediaVideo } from "../ui/MediaHelpers";
import { RecordFields } from "../ui/RecordFields";

export function ItemModal({
  group,
  item,
  onClose,
}: {
  group: ContentArea;
  item: ContentRecord | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
  }, [item]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleBackdropClick = (e: MouseEvent) => {
      if (e.target === dialog) onClose();
    };
    dialog.addEventListener("click", handleBackdropClick);
    return () => dialog.removeEventListener("click", handleBackdropClick);
  }, [onClose]);

  const category = item && "category" in item ? item.category : undefined;
  const formattedDate = item
    ? formatRecordDate({
        date: "date" in item ? item.date : undefined,
        startDate: "startDate" in item ? item.startDate : undefined,
        endDate: "endDate" in item ? item.endDate : undefined,
      })
    : "";
  const status = item && "status" in item ? item.status : undefined;
  const registration = item && "registration" in item ? item.registration : undefined;
  const venue = item && "venue" in item ? item.venue : undefined;
  const location = item && "location" in item ? item.location : undefined;
  const summary = item && "summary" in item ? item.summary : undefined;
  const body = item && "body" in item ? item.body : undefined;
  const medals = item && "medals" in item ? item.medals : undefined;
  const video = item && "video" in item ? item.video : undefined;
  const safeVideo = Boolean(video && isSafeUrl(video.src));
  const posterUrl = item?.image?.src && isSafeUrl(item.image.src) ? item.image.src : undefined;

  return (
    <dialog
      ref={dialogRef}
      className="item-modal"
      aria-labelledby="modal-item-title"
      onClose={onClose}
    >
      {item && (
        <div className="item-modal-shell">
          <div className="item-modal-head">
            <div className="card-badges">
              {group !== "news" && category && <span className="category-pill">{category}</span>}
              {formattedDate && <span className="status-pill">{formattedDate}</span>}
              {status && (
                <span className="status-pill">
                  {registration ? "Registration Open" : status === "past" ? "Past" : "Upcoming"}
                </span>
              )}
            </div>
            <button
              type="button"
              className="icon modal-close"
              onClick={onClose}
              aria-label="Close popup"
            >
              ×
            </button>
          </div>

          {(safeVideo && video) || item.image ? (
            <div className="item-modal-media">
              {safeVideo && video ? (
                <MediaVideo media={video} poster={posterUrl} className="item-modal-video" />
              ) : (
                item.image && <MediaImage media={item.image} className="item-modal-image" />
              )}
            </div>
          ) : null}

          <div className="item-modal-body">
            <h3 id="modal-item-title">{item.title}</h3>
            {(venue || location) && (
              <p className="record-venue item-modal-venue">
                <OutlineIcon kind="map" />
                <span>{[venue, location].filter(Boolean).join(", ")}</span>
              </p>
            )}
            {summary && <p className="item-modal-lead">{summary}</p>}
            {body && <p className="item-modal-copy">{body}</p>}
            {medals && medals.length > 0 && (
              <div className="modal-medals">
                <strong>Recorded Medals ({medals.length})</strong>
                <div className="modal-medal-list">
                  {medals.map((m, idx) => (
                    <div key={`${m.athlete}-${m.event ?? ""}-${idx}`} className="modal-medal-row">
                      <span className={`medal-pill ${m.medal.toLowerCase()}`}>{m.medal}</span>
                      <span>
                        <strong>{m.athlete}</strong> · {m.tier}
                        {m.event ? ` (${m.event})` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {group === "dojos" && <RecordFields group={group} item={item} />}
            <div className="item-modal-actions">
              <button type="button" className="btn primary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
