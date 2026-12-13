import { categories } from "../../../shared/constants/categories";
import { getDojos } from "../../../services/dojosService";
import { Cards } from "../../../shared/components/cards/Cards";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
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
  const { data: records, loading, error, retry } = useAsyncData(getDojos);
  if (loading || error || !records) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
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
