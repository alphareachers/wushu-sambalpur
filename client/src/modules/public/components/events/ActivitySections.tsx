import { Link } from "react-router-dom";
import { Cards } from "../../../../shared/components/cards/Cards";
import { Empty } from "../../../../shared/components/ui/MediaHelpers";
import { routePath } from "../../../../shared/utils/routing";
import type { EventItem, GalleryAlbum } from "../../../../types";

export function linkedEvent(item: GalleryAlbum | EventItem, events: EventItem[] = []) {
  const eventId = "eventId" in item ? item.eventId : undefined;
  return events.find((event) => event.id === eventId);
}

export function activityType(
  item: GalleryAlbum | EventItem,
  group: "events" | "gallery",
  events: EventItem[] = [],
) {
  const category =
    (group === "gallery" ? linkedEvent(item, events)?.category : undefined) || item.category;
  return category === "Matches"
    ? "Tournaments"
    : category === "Training"
      ? "Camps"
      : category || "Other Activities";
}

type ActivitySectionsProps =
  | {
      group: "events";
      items: EventItem[];
      types: string[];
      list: boolean;
      video: boolean;
      events?: EventItem[];
    }
  | {
      group: "gallery";
      items: GalleryAlbum[];
      types: string[];
      list: boolean;
      video: boolean;
      events?: EventItem[];
    };

export function ActivitySections(props: ActivitySectionsProps) {
  const events = props.events ?? [];
  const populatedTypes = props.types.filter((type) =>
    props.items.some((item) => activityType(item, props.group, events) === type),
  );
  return (
    <>
      {populatedTypes.length > 1 && (
        <div
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-8"
          aria-label="Browse by activity type"
          style={
            populatedTypes.length < 4
              ? { gridTemplateColumns: `repeat(${populatedTypes.length}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {populatedTypes.map((type) => (
            <button
              key={type}
              type="button"
              className="glass-card compact-jump text-center font-bold"
              onClick={() => {
                const heading = document.getElementById(`activity-${type}`);
                heading?.focus({ preventScroll: true });
                heading?.scrollIntoView({ block: "start" });
              }}
            >
              {type} <span aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      )}
      {!props.items.length && (
        <Empty>No results match this view. Try another category or filter.</Empty>
      )}
      {populatedTypes.map((type) => {
        if (props.group === "gallery") {
          const matches = props.items.filter(
            (item) => activityType(item, "gallery", events) === type,
          );
          const eventGroups = new Map<string, { title: string; items: GalleryAlbum[] }>();
          for (const item of matches) {
            const event = linkedEvent(item, events);
            const key = event?.id ?? "unlinked";
            const bucket = eventGroups.get(key) ?? {
              title: event?.title ?? "Albums without a linked camp",
              items: [],
            };
            bucket.items.push(item);
            eventGroups.set(key, bucket);
          }
          return (
            <section key={type} className="mb-10" aria-labelledby={`activity-${type}`}>
              <h2
                id={`activity-${type}`}
                tabIndex={-1}
                className="section-subhead text-center mb-5 scroll-mt-28"
              >
                {type}
              </h2>
              {[...eventGroups].map(([key, event]) => (
                <section key={key} className="mb-6">
                  <h3 className="text-center mb-4">{event.title}</h3>
                  <Cards group="gallery" items={event.items} />
                </section>
              ))}
            </section>
          );
        }

        const matches = props.items.filter((item) => activityType(item, "events", events) === type);
        return (
          <section key={type} className="mb-10" aria-labelledby={`activity-${type}`}>
            <h2
              id={`activity-${type}`}
              tabIndex={-1}
              className="section-subhead text-center mb-5 scroll-mt-28"
            >
              {type}
            </h2>
            <Cards group="events" items={matches} list={props.list} />
          </section>
        );
      })}
      {props.video && !props.items.length && (
        <div className="center-cta">
          <Link className="text-link" to={routePath("gallery")}>
            Browse photo albums ↗
          </Link>
        </div>
      )}
    </>
  );
}
