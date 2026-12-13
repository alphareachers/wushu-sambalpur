import { getEvents } from "../../../services/eventsService";
import type { ContentRecord, EventItem, Media } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";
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
  group: string;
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
        const registration = item && "registration" in item ? item.registration : false;
        const value =
          key === "status" && registration
            ? "Registration Open"
            : key === "eventId" && typeof raw === "string"
              ? allEvents.find((event) => event.id === raw)?.title
              : key === "media" && Array.isArray(raw)
                ? String(raw.filter((media) => media.kind === "photo").length)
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
