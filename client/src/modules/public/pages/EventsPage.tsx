import { categories } from "../../../shared/constants/categories";
import { getEvents } from "../../../services/eventsService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { ActivitySections, activityType } from "../components/events/ActivitySections";
import { EventsCalendar } from "../components/events/EventsCalendar";
import { FilterBar } from "../components/events/FilterBar";

type EventsPageProps = {
  view?: string;
  search: string;
  category: string;
  list: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onListChange: (value: boolean) => void;
  onClearFilters: () => void;
};

const eventTabs = [
  ["All Camps & Events", ""],
  ["Upcoming", "upcoming"],
  ["Past", "past"],
];

export function EventsPage({
  view,
  search,
  category,
  list,
  onSearchChange,
  onCategoryChange,
  onListChange,
  onClearFilters,
}: EventsPageProps) {
  const { data: records, loading, error, retry } = useAsyncData(getEvents);
  if (loading || error || !records) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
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
        onSearchChange={onSearchChange}
        onCategoryChange={onCategoryChange}
        onListChange={onListChange}
        onClearFilters={onClearFilters}
      />
      <div className="mb-8">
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
