import { categories } from "../../../shared/constants/categories";
import { getEvents } from "../../../services/eventsService";
import { getGalleryAlbums } from "../../../services/galleryService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { ActivitySections, activityType, linkedEvent } from "../components/events/ActivitySections";
import { FilterBar } from "../components/events/FilterBar";

type GalleryPageProps = {
  view?: string;
  search: string;
  category: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onClearFilters: () => void;
};

const galleryTabs = [
  ["All Media", ""],
  ["Photo Gallery", "photos"],
  ["Video Gallery", "videos"],
  ["Albums", "albums"],
];

export function GalleryPage({
  view,
  search,
  category,
  onSearchChange,
  onCategoryChange,
  onClearFilters,
}: GalleryPageProps) {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [records, events] = await Promise.all([getGalleryAlbums(), getEvents()]);
    return { records, events };
  });
  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const { records, events } = data;
  const options = [
    ...new Set([
      ...(categories.gallery ?? []),
      ...records.map((item) => activityType(item, "gallery", events)),
    ]),
  ];
  const query = search.trim().toLowerCase();
  const items = records.filter(
    (item) =>
      (!view || (view === "albums" && !!item.eventId) || item.type === view) &&
      (!category || activityType(item, "gallery", events) === category) &&
      [
        item.title,
        item.summary,
        item.category,
        activityType(item, "gallery", events),
        linkedEvent(item, events)?.title,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );

  return (
    <>
      <FilterBar
        page="gallery"
        view={view}
        tabs={galleryTabs}
        options={options}
        search={search}
        category={category}
        onSearchChange={onSearchChange}
        onCategoryChange={onCategoryChange}
        onClearFilters={onClearFilters}
      />
      <ActivitySections
        group="gallery"
        items={items}
        types={category ? [category] : options}
        list={false}
        video={view === "videos"}
        events={events}
      />
    </>
  );
}
