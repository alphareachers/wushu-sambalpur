import { fieldsFor } from "../../../config/siteSettings";
import { getEvents } from "../../../services/eventsService";
import type { Entry } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";

export function RecordFields({
  group,
  item,
  events,
}: {
  group: string;
  item?: Entry;
  events?: Entry[];
}) {
  const hasProvidedEvents = !!events;
  const { data: loadedEvents } = useAsyncData(
    () =>
      hasProvidedEvents
        ? Promise.resolve([])
        : group === "gallery"
          ? getEvents()
          : Promise.resolve([]),
    [group, hasProvidedEvents],
  );
  const allEvents = events ?? loadedEvents ?? [];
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
