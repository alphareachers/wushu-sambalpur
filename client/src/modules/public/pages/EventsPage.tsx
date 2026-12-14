import { useSearchParams } from "react-router-dom";
import { getEvents } from "../../../services/eventsService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { nextFilterSearchParams } from "../../../shared/utils/routing";
import { ActivitySections, activityType } from "../components/events/ActivitySections";
import { EventsCalendar } from "../components/events/EventsCalendar";
import { FilterBar } from "../components/events/FilterBar";

const eventTabs = [
  ["All Camps & Events", ""],
  ["Upcoming", "upcoming"],
  ["Past", "past"],
];

export function EventsPage({ view }: { view?: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: records, loading, error, retry } = useAsyncData(getEvents);

  if (loading || error || !records) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const search = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";
  const list = searchParams.get("view") === "list";

  const options = [
    ...new Set([
      ...(categories.events ?? []),
      ...records.map((item) => activityType(item, "events")),
    ]),
  ];

  const query = search.trim().toLowerCase();
  const items = records.filter(
    (item) =>
      (!view || item.status === view) &&
      (!category || activityType(item, "events") === category) &&
      [
        item.title,
        item.summary,
        item.location,
        item.venue,
        item.category,
        activityType(item, "events"),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );

  return (
    <>
      <FilterBar
        page="events"
        view={view}
        tabs={eventTabs}
        options={options}
        search={search}
        category={category}
        list={list}
        showLayoutToggle
        onSearchChange={(value) =>
          setSearchParams(nextFilterSearchParams(searchParams, { q: value }), { replace: true })
        }
        onCategoryChange={(value) =>
          setSearchParams(nextFilterSearchParams(searchParams, { category: value }))
        }
        onListChange={(nextList) =>
          setSearchParams(
            nextFilterSearchParams(searchParams, { view: nextList ? "list" : null }),
            { replace: true },
          )
        }
        onClearFilters={() =>
          setSearchParams(nextFilterSearchParams(searchParams, { q: null, category: null }))
        }
      />
      <div className="calendar-section-wrap">
        <EventsCalendar events={items} />
      </div>
      <ActivitySections
        group="events"
        items={items}
        types={category ? [category] : options}
        list={list}
        video={false}
      />
    </>
  );
}
