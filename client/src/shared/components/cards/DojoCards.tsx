import type { Entry } from "../../../types";
import { MediaImage } from "../ui/MediaHelpers";
import { RecordFields } from "../ui/RecordFields";

export function DojoCards({ items }: { items: Entry[] }) {
  return (
    <div className="dojo-grid" data-count={items.length <= 1 ? "1" : "2"}>
      {items.map((item) => (
        <article className="dojo-card" key={item.id}>
          <div className="dojo-card-top">
            {item.image && <MediaImage media={item.image} className="dojo-thumb" />}
            <div className="dojo-summary">
              {item.locality && <span className="category-pill">{item.locality}</span>}
              <h3>{item.title}</h3>
              {item.location && <p className="one-line">{item.location}</p>}
            </div>
          </div>
          <details className="dojo-collapse">
            <summary>
              Coach, Timings &amp; Contact
              <span aria-hidden="true" />
            </summary>
            <div className="dojo-collapse-body">
              <RecordFields group="dojos" item={item} />
            </div>
          </details>
        </article>
      ))}
    </div>
  );
}
