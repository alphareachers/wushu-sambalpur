import { useSearchParams } from "react-router-dom";
import { getDojos } from "../../../services/dojosService";
import { Cards } from "../../../shared/components/cards/Cards";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { categories } from "../../../shared/constants/categories";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { nextFilterSearchParams } from "../../../shared/utils/routing";
import { FilterBar } from "../components/events/FilterBar";

export function DojosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: records, loading, error, retry } = useAsyncData(getDojos);

  if (loading || error || !records) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const search = searchParams.get("q") ?? "";
  const category = searchParams.get("category") ?? "";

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
      <Cards group="dojos" items={items} />
    </>
  );
}
