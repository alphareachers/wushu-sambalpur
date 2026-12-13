import { useEffect, useRef } from "react";
import type { Entry } from "../../../types";
import { OutlineIcon } from "../ui/Icon";
import { MediaImage } from "../ui/MediaHelpers";
import { RecordFields } from "../ui/RecordFields";

export function ItemModal({
  group,
  item,
  onClose,
}: {
  group: string;
  item: Entry | null;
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
              {group !== "news" && item.category && (
                <span className="category-pill">{item.category}</span>
              )}
              {item.date && <span className="status-pill">{item.date}</span>}
              {item.status && (
                <span className="status-pill">
                  {item.registration
                    ? "Registration Open"
                    : item.status === "past"
                      ? "Past"
                      : "Upcoming"}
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

          {item.image && (
            <div className="item-modal-media">
              <MediaImage media={item.image} className="item-modal-image" />
            </div>
          )}

          <div className="item-modal-body">
            <h3 id="modal-item-title">{item.title}</h3>
            {item.venue && (
              <p className="record-venue">
                <OutlineIcon kind="map" /> {item.venue}
              </p>
            )}
            {item.location && <p className="record-venue">{item.location}</p>}
            {item.summary && <p className="item-modal-lead">{item.summary}</p>}
            {item.body && <p className="item-modal-copy">{item.body}</p>}
            {item.medals && item.medals.length > 0 && (
              <div className="modal-medals">
                <strong>Recorded Medals ({item.medals.length})</strong>
                <div className="modal-medal-list">
                  {item.medals.map((m, idx) => (
                    <div key={`${m.athlete}-${idx}`} className="modal-medal-row">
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
