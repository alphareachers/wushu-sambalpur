import { useSearchParams } from "react-router-dom";
import { getDojos } from "../../../services/dojosService";
import { Cards } from "../../../shared/components/cards/Cards";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { matchesSearchQuery, nextFilterSearchParams } from "../../../shared/utils/routing";
import { FilterBar } from "../components/events/FilterBar";

export function DojosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: records, loading, error, retry } = useAsyncData(getDojos);

  if (loading || error || !records) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const search = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";

  const items = records.filter(
    (item) =>
      (!category || item.locality === category) &&
      matchesSearchQuery(search, [
        item.title,
        item.summary,
        item.body,
        item.location,
        item.locality,
        item.instructor,
        item.training,
        item.contact,
      ]),
  );

  return (
    <>
      <FilterBar
        page="dojos"
        options={categories.dojos}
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
      <Cards group="dojos" items={items} />
    </>
  );
}
