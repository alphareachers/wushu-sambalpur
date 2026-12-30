import { useSearchParams } from "react-router-dom";
import { getEvents } from "../../../services/eventsService";
import { getGalleryAlbums } from "../../../services/galleryService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { formatDate } from "../../../shared/utils/dates";
import { matchesSearchQuery, nextFilterSearchParams } from "../../../shared/utils/routing";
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

  const items = records.filter((item) => {
    const hasPhoto = item.media?.some((m) => m.kind === "photo") ?? false;
    const hasVideo = item.media?.some((m) => m.kind === "video") ?? false;
    const matchesView =
      !view ||
      (view === "albums" && Boolean(item.eventId)) ||
      (view === "photos" && (item.type === "photos" || hasPhoto)) ||
      (view === "videos" && (item.type === "videos" || hasVideo));
    return (
      matchesView &&
      (!category || activityType(item, "gallery", events) === category) &&
      matchesSearchQuery(search, [
        item.title,
        item.summary,
        item.category,
        item.type,
        item.date,
        formatDate(item.date),
        activityType(item, "gallery", events),
        linkedEvent(item, events)?.title,
        ...(item.media ?? []).map((asset) => asset.alt),
      ])
    );
  });

  return (
    <>
      <FilterBar
        page="gallery"
        view={view}
        tabs={galleryTabs}
        options={options}
        search={search}
        category={category}
        resultCount={items.length}
        onSearchChange={(value) =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { q: value }), { replace: true })
        }
        onCategoryChange={(value) =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { category: value }))
        }
        onClearFilters={() =>
          setSearchParams((prev) => nextFilterSearchParams(prev, { q: null, category: null }))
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
