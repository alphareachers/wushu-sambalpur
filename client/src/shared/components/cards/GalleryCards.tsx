import { Link } from "react-router-dom";
import type { GalleryAlbum } from "../../../types";
import { gridCount, routePath } from "../../utils/routing";
import { formatDate } from "../../utils/dates";
import { MediaImage } from "../ui/MediaHelpers";

export function GalleryCards({ items }: { items: GalleryAlbum[] }) {
  return (
    <div className="gallery-grid" data-count={gridCount(items.length)}>
      {items.map((item) => (
        <Link className="gallery-card" key={item.id} to={routePath(`gallery/${item.id}`)}>
          {item.image && <MediaImage media={item.image} className="gallery-card-img" />}
          <div className="gallery-overlay">
            <div className="card-badges">
              {item.category && <span className="category-pill">{item.category}</span>}
              <span className="status-pill">
                {item.media?.filter((m) => m.kind === "photo").length ?? 0} photos
              </span>
            </div>
            <h3 className="one-line">{item.title}</h3>
            {item.date && <p className="gallery-date">{formatDate(item.date)} · Open Album ↗</p>}
          </div>
        </Link>
      ))}
    </div>
  );
}
