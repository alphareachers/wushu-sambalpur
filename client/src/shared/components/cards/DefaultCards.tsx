import { useState } from "react";
import type { ContentArea, ContentRecord } from "../../../types";
import { gridCount } from "../../utils/routing";
import { ItemModal } from "../modals/ItemModal";
import { MediaImage } from "../ui/MediaHelpers";

export function DefaultCards({
  group,
  items,
  list = false,
}: {
  group: ContentArea;
  items: ContentRecord[];
  list?: boolean;
}) {
  const [activeItem, setActiveItem] = useState<ContentRecord | null>(null);

  return (
    <>
      <div
        className={`listing-grid ${list ? "is-list-mode" : ""}`}
        data-count={gridCount(items.length)}
      >
        {items.map((item) => {
          const category = "category" in item ? item.category : undefined;
          const position = "position" in item ? item.position : undefined;
          const summary = "summary" in item ? item.summary : undefined;
          return (
            <article className="card editorial-card populated-card" key={item.id}>
              {item.image && (
                <div className="card-visual">
                  <MediaImage media={item.image} className="card-image" />
                </div>
              )}
              <div className="editorial-body">
                {(category || position) && (
                  <div className="card-badges">
                    {category && <span className="category-pill">{category}</span>}
                    {position && (
                      <span className={`medal-pill ${position.toLowerCase().split(" ")[0]}`}>
                        {position}
                      </span>
                    )}
                  </div>
                )}
                <h3 className="one-line">{item.title}</h3>
                {summary && <p className="one-line">{summary}</p>}
                <button type="button" className="text-link" onClick={() => setActiveItem(item)}>
                  View Details ↗
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <ItemModal group={group} item={activeItem} onClose={() => setActiveItem(null)} />
    </>
  );
}
