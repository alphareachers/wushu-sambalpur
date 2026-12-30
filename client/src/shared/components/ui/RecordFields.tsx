import { getEvents } from "../../../services/eventsService";
import type { ContentArea, ContentRecord, EventItem, Media } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";
import { formatDate, formatDateRange } from "../../utils/dates";
import { fieldsFor } from "./recordFieldLabels";

function readField(item: ContentRecord | undefined, key: string): string | Media[] | undefined {
  if (!item || !(key in item)) return undefined;
  const raw = Reflect.get(item, key);
  if (typeof raw === "string" || Array.isArray(raw)) {
    return raw as string | Media[];
  }
  return undefined;
}

export function RecordFields({
  group,
  item,
  events,
}: {
  group: ContentArea;
  item?: ContentRecord;
  events?: EventItem[];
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
        const raw = readField(item, key);
        const mediaList = readField(item, "media");
        const registration = item && "registration" in item ? item.registration : false;
        const endDate = item && "endDate" in item ? item.endDate : undefined;
        const value =
          key === "status" && registration
            ? "Registration Open"
            : key === "startDate" && typeof raw === "string"
              ? formatDateRange(raw, endDate)
              : key === "date" && typeof raw === "string"
                ? formatDate(raw)
                : key === "eventId" && typeof raw === "string"
                  ? allEvents.find((event) => event.id === raw)?.title
                  : key === "media" && Array.isArray(mediaList)
                    ? String(mediaList.filter((asset) => asset.kind === "photo").length)
                    : key === "videos" && Array.isArray(mediaList)
                      ? String(mediaList.filter((asset) => asset.kind === "video").length)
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
