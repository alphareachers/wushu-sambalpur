import { useState } from "react";
import type { NewsItem } from "../../../types";
import { gridCount } from "../../utils/routing";
import { formatDate } from "../../utils/dates";
import { ItemModal } from "../modals/ItemModal";
import { MediaImage } from "../ui/MediaHelpers";

export function NewsCards({ items }: { items: NewsItem[] }) {
  const [activeItem, setActiveItem] = useState<NewsItem | null>(null);

  return (
    <>
      <div className="news-list" data-count={gridCount(items.length)}>
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            className="news-row-card"
            onClick={() => setActiveItem(item)}
          >
            {item.image && (
              <div className="news-row-thumb">
                <MediaImage media={item.image} className="news-thumb-img" />
              </div>
            )}
            <div className="news-row-main">
              <div className="news-row-top">
                {item.date && <span className="record-date">{formatDate(item.date)}</span>}
                {item.video?.src && <span className="status-pill">Video</span>}
              </div>
              <h3>{item.title}</h3>
              {item.summary && <p className="one-line">{item.summary}</p>}
            </div>
            <span className="news-row-cta" aria-hidden="true">
              Read ↗
            </span>
          </button>
        ))}
      </div>
      <ItemModal group="news" item={activeItem} onClose={() => setActiveItem(null)} />
    </>
  );
}
