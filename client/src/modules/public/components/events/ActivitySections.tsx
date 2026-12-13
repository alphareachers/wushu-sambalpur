import { Cards } from "../../../../shared/components/cards/Cards";
import { Empty } from "../../../../shared/components/ui/MediaHelpers";
import { href } from "../../../../shared/utils/routing";
import type { Entry } from "../../../../types";

export function linkedEvent(item: Entry, events: Entry[] = []) {
  return events.find((event) => event.id === item.eventId);
}

export function activityType(item: Entry, group: string, events: Entry[] = []) {
  const category =
    (group === "gallery" ? linkedEvent(item, events)?.category : undefined) || item.category;
  return category === "Matches"
    ? "Tournaments"
    : category === "Training"
      ? "Camps"
      : category || "Other Activities";
}

export function ActivitySections({
  group,
  items,
  types,
  list,
  video,
  events = [],
}: {
  group: string;
  items: Entry[];
  types: string[];
  list: boolean;
  video: boolean;
  events?: Entry[];
}) {
  const populatedTypes = types.filter((type) =>
    items.some((item) => activityType(item, group, events) === type),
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
      {!items.length && <Empty>No results match this view. Try another category or filter.</Empty>}
      {populatedTypes.map((type) => {
        const matches = items.filter((item) => activityType(item, group, events) === type);
        const eventGroups = new Map<string, { title: string; items: Entry[] }>();
        if (group === "gallery")
          for (const item of matches) {
            const event = linkedEvent(item, events);
            const key = event?.id ?? "";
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
            {group === "gallery" ? (
              [...eventGroups].map(([key, event]) => (
                <section key={key} className="mb-6">
                  <h3 className="text-center mb-4">{event.title}</h3>
                  <Cards group="gallery" items={event.items} />
                </section>
              ))
            ) : (
              <Cards group={group} items={matches} list={list} />
            )}
          </section>
        );
      })}
      {video && !items.length && (
        <div className="center-cta">
          <a className="text-link" href={href("gallery")}>
            Browse photo albums ↗
          </a>
        </div>
      )}
    </>
  );
}
