import { Link } from "react-router-dom";
import { pageTitles } from "../../../../shared/constants/navigation";
import { routePath } from "../../../../shared/utils/routing";

type FilterBarProps = {
  page: string;
  view?: string;
  tabs?: string[][] | null;
  options: string[];
  search: string;
  category: string;
  resultCount?: number;
  list?: boolean;
  showLayoutToggle?: boolean;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onListChange?: (value: boolean) => void;
  onClearFilters: () => void;
};

export function FilterBar({
  page,
  view,
  tabs,
  options,
  search,
  category,
  resultCount,
  list = false,
  showLayoutToggle = false,
  onSearchChange,
  onCategoryChange,
  onListChange,
  onClearFilters,
}: FilterBarProps) {
  const hasActiveFilter = Boolean(search.trim() || category);

  return (
    <>
      {tabs && (
        <nav className="filter-links" aria-label={`${pageTitles[page]} filters`}>
          {tabs.map(([label, key]) => (
            <Link
              key={label}
              to={routePath(key ? `${page}/${key}` : page)}
              aria-current={(view || "") === key ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
      <div className="filter-panel glass-panel-sm">
        <label htmlFor={`filter-search-${page}`}>
          Search {pageTitles[page].toLowerCase()}
          <input
            id={`filter-search-${page}`}
            type="search"
            autoComplete="off"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search…"
          />
        </label>
        <label htmlFor={`filter-category-${page}`}>
          {page === "dojos" ? "Location" : "Category"}
          <select
            id={`filter-category-${page}`}
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
          >
            <option value="">{page === "dojos" ? "All locations" : "All categories"}</option>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        {showLayoutToggle && onListChange && (
          <div className="view-controls">
            <button type="button" aria-pressed={!list} onClick={() => onListChange(false)}>
              Grid
            </button>
            <button type="button" aria-pressed={list} onClick={() => onListChange(true)}>
              List
            </button>
          </div>
        )}
        {hasActiveFilter && (
          <button type="button" className="text-link" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
      {hasActiveFilter && typeof resultCount === "number" && (
        <p className="filter-results-summary" aria-live="polite">
          Showing {resultCount} matching {resultCount === 1 ? "result" : "results"}
          {search.trim() ? ` for “${search.trim()}”` : ""}
        </p>
      )}
    </>
  );
}
