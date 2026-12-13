import { categories } from "../../../config/siteSettings";
import { contentService } from "../../../services/contentService";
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
  const records = contentService.getListings("gallery");
  const options = [
    ...new Set([
      ...(categories.gallery ?? []),
      ...records.map((item) => activityType(item, "gallery")),
    ]),
  ];
  const query = search.trim().toLowerCase();
  const items = records.filter(
    (item) =>
      (!view || (view === "albums" && !!item.eventId) || item.type === view) &&
      (!category || activityType(item, "gallery") === category) &&
      [
        item.title,
        item.summary,
        item.category,
        activityType(item, "gallery"),
        linkedEvent(item)?.title,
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
      />
    </>
  );
}
