import { useSearchParams } from "react-router-dom";
import { getEvents } from "../../../services/eventsService";
import { getGalleryAlbums } from "../../../services/galleryService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { nextFilterSearchParams } from "../../../shared/utils/routing";
import { ActivitySections, activityType, linkedEvent } from "../components/events/ActivitySections";
import { FilterBar } from "../components/events/FilterBar";

const galleryTabs = [
  ["All Media", ""],
  ["Photo Gallery", "photos"],
  ["Video Gallery", "videos"],
  ["Albums", "albums"],
];

export function GalleryPage({ view }: { view?: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [records, events] = await Promise.all([getGalleryAlbums(), getEvents()]);
    return { records, events };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { records, events } = data;
  const search = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";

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
        onSearchChange={(value) =>
          setSearchParams(nextFilterSearchParams(searchParams, { q: value }), { replace: true })
        }
        onCategoryChange={(value) =>
          setSearchParams(nextFilterSearchParams(searchParams, { category: value }))
        }
        onClearFilters={() =>
          setSearchParams(nextFilterSearchParams(searchParams, { q: null, category: null }))
        }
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
