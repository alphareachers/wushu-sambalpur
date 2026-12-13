import { categories } from "../../../config/siteSettings";
import { contentService } from "../../../services/contentService";
import { Cards } from "../../../shared/components/cards/Cards";
import { FilterBar } from "../components/events/FilterBar";

type DojosPageProps = {
  search: string;
  category: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onClearFilters: () => void;
};

export function DojosPage({
  search,
  category,
  onSearchChange,
  onCategoryChange,
  onClearFilters,
}: DojosPageProps) {
  const records = contentService.getListings("dojos");
  const query = search.trim().toLowerCase();
  const items = records.filter(
    (item) =>
      (!category || item.locality === category) &&
      [item.title, item.summary, item.location, item.locality, item.instructor]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );

  return (
    <>
      <FilterBar
        page="dojos"
        options={categories.dojos}
        search={search}
        category={category}
        onSearchChange={onSearchChange}
        onCategoryChange={onCategoryChange}
        onClearFilters={onClearFilters}
      />
      <Cards group="dojos" items={items} filtered={!!(query || category)} />
    </>
  );
}
