import { useState } from "react";
import type { Entry } from "../../../types";
import { gridCount } from "../../utils/routing";
import { ItemModal } from "../modals/ItemModal";
import { MediaImage } from "../ui/MediaHelpers";

export function DefaultCards({
  group,
  items,
  list = false,
}: {
  group: string;
  items: Entry[];
  list?: boolean;
}) {
  const [activeItem, setActiveItem] = useState<Entry | null>(null);

  return (
    <>
      <div
        className={`listing-grid ${list ? "list-mode" : ""}`}
        data-count={gridCount(items.length)}
      >
        {items.map((item) => (
          <article className="card editorial-card populated-card" key={item.id}>
            {item.image && (
              <div className="card-visual">
                <MediaImage media={item.image} className="card-image" />
              </div>
            )}
            <div className="editorial-body">
              {(item.category || item.position) && (
                <div className="card-badges">
                  {item.category && <span className="category-pill">{item.category}</span>}
                  {item.position && (
                    <span className={`medal-pill ${item.position.toLowerCase().split(" ")[0]}`}>
                      {item.position}
                    </span>
                  )}
                </div>
              )}
              <h3 className="one-line">{item.title}</h3>
              {item.summary && <p className="one-line">{item.summary}</p>}
              <button type="button" className="text-link" onClick={() => setActiveItem(item)}>
                View Details ↗
              </button>
            </div>
          </article>
        ))}
      </div>
      <ItemModal group={group} item={activeItem} onClose={() => setActiveItem(null)} />
    </>
  );
}
