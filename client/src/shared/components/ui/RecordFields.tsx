import { fieldsFor } from "../../../config/siteSettings";
import type { Entry } from "../../../data";
import { contentService } from "../../../services/contentService";

export function RecordFields({ group, item }: { group: string; item?: Entry }) {
  const allEvents = contentService.getListings("events");
  return (
    <dl className="field-grid">
      {fieldsFor(group).map(([label, key]) => {
        const raw = item?.[key];
        const value =
          key === "status" && item?.registration
            ? "Registration Open"
            : key === "eventId"
              ? allEvents.find((event) => event.id === raw)?.title
              : key === "media" && item
                ? String(item.media?.filter((media) => media.kind === "photo").length ?? 0)
                : typeof raw === "string"
                  ? raw
                  : undefined;
        return (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span aria-label="Not published">-</span>}</dd>
          </div>
        );
      })}
    </dl>
  );
}
