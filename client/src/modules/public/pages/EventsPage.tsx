import { useSearchParams } from "react-router-dom";
import { getEvents } from "../../../services/eventsService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { formatDateRange } from "../../../shared/utils/dates";
import { matchesSearchQuery, nextFilterSearchParams } from "../../../shared/utils/routing";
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
  const hasActiveFilter = Boolean(search.trim() || category);

  const options = [
    ...new Set([
      ...(categories.events ?? []),
      ...records.map((item) => activityType(item, "events")),
    ]),
  ];

  const items = records.filter(
    (item) =>
      (!view || item.status === view) &&
      (!category || activityType(item, "events") === category) &&
      matchesSearchQuery(search, [
        item.title,
        item.summary,
        item.body,
        item.location,
        item.venue,
        item.category,
        item.status,
        item.startDate,
        item.endDate,
        formatDateRange(item.startDate, item.endDate),
        activityType(item, "events"),
        ...(item.subEvents ?? []).flatMap((sub) => [sub.title, sub.summary, sub.venue]),
      ]),
  );

  const calendarSection = (
    <div className="calendar-section-wrap">
      <EventsCalendar key={items.map((item) => item.id).join(",") || "empty"} events={items} />
    </div>
  );

  const resultsSection = (
    <ActivitySections
      group="events"
      items={items}
      types={category ? [category] : options}
      list={list}
      video={false}
    />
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
        resultCount={items.length}
        list={list}
        showLayoutToggle
        onSearchChange={(value) =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { q: value }), { replace: true })
        }
        onCategoryChange={(value) =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { category: value }))
        }
        onListChange={(nextList) =>
          setSearchParams(
            (prev) => nextFilterSearchParams(prev, { view: nextList ? "list" : null }),
            { replace: true },
          )
        }
        onClearFilters={() =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { q: null, category: null }))
        }
      />
      {hasActiveFilter ? (
        <>
          {resultsSection}
          {calendarSection}
        </>
      ) : (
        <>
          {calendarSection}
          {resultsSection}
        </>
      )}
    </>
  );
}
