import { Link } from "react-router-dom";
import type { GalleryAlbum } from "../../../types";
import { gridCount, routePath } from "../../utils/routing";
import { formatDate } from "../../utils/dates";
import { MediaImage } from "../ui/MediaHelpers";

export function GalleryCards({ items }: { items: GalleryAlbum[] }) {
  return (
    <div className="gallery-grid" data-count={gridCount(items.length)}>
      {items.map((item) => {
        const photoCount = item.media?.filter((m) => m.kind === "photo").length ?? 0;
        const videoCount = item.media?.filter((m) => m.kind === "video").length ?? 0;
        const isVideoOnly = videoCount > 0 && photoCount === 0;
        const summaryParts: string[] = [];
        if (photoCount > 0)
          summaryParts.push(`${photoCount} ${photoCount === 1 ? "photo" : "photos"}`);
        if (videoCount > 0)
          summaryParts.push(`${videoCount} ${videoCount === 1 ? "video" : "videos"}`);
        if (summaryParts.length === 0) {
          summaryParts.push(item.type === "videos" ? "0 videos" : "0 photos");
        }
        return (
          <Link className="gallery-card" key={item.id} to={routePath(`gallery/${item.id}`)}>
            {item.image && <MediaImage media={item.image} className="gallery-card-img" />}
            <div className="gallery-overlay">
              <div className="card-badges">
                {item.category && <span className="category-pill">{item.category}</span>}
                <span className="status-pill">{summaryParts.join(" · ")}</span>
              </div>
              <h3 className="one-line">{item.title}</h3>
              {item.date && (
                <p className="gallery-date">
                  {formatDate(item.date)} · {isVideoOnly ? "Watch Video ↗" : "Open Album ↗"}
                </p>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}
