import { useState } from "react";
import type { EventItem } from "../../../types";
import { gridCount } from "../../utils/routing";
import { formatDateRange } from "../../utils/dates";
import { ItemModal } from "../modals/ItemModal";
import { MediaImage } from "../ui/MediaHelpers";

export function EventCards({ items, list = false }: { items: EventItem[]; list?: boolean }) {
  const [activeItem, setActiveItem] = useState<EventItem | null>(null);

  return (
    <>
      <div
        className={`event-grid ${list ? "is-list-mode" : ""}`}
        data-count={gridCount(items.length)}
      >
        {items.map((item) => (
          <article className="event-card" key={item.id}>
            {item.image && (
              <div className="event-visual">
                <MediaImage media={item.image} className="event-image" />
                {item.startDate && (
                  <span className="event-date-chip">
                    {formatDateRange(item.startDate, item.endDate)}
                  </span>
                )}
              </div>
            )}
            <div className="event-body">
              <div className="card-badges">
                {item.category && <span className="category-pill">{item.category}</span>}
                {item.status && (
                  <span className="status-pill">
                    {item.registration
                      ? "Registration Open"
                      : item.status === "past"
                        ? "Past"
                        : "Upcoming"}
                  </span>
                )}
                {item.video?.src && <span className="status-pill">Video</span>}
              </div>
              <h3 className="one-line">{item.title}</h3>
              {item.venue && <p className="record-venue one-line">{item.venue}</p>}
              {item.summary && <p className="one-line">{item.summary}</p>}
              <button type="button" className="text-link" onClick={() => setActiveItem(item)}>
                Camp &amp; Event Details ↗
              </button>
            </div>
          </article>
        ))}
      </div>
      <ItemModal group="events" item={activeItem} onClose={() => setActiveItem(null)} />
    </>
  );
}
