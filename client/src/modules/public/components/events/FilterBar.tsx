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
  list = false,
  showLayoutToggle = false,
  onSearchChange,
  onCategoryChange,
  onListChange,
  onClearFilters,
}: FilterBarProps) {
  return (
    <>
      {tabs && (
        <nav className="filter-links justify-center" aria-label={`${pageTitles[page]} filters`}>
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
        <label>
          Search {pageTitles[page].toLowerCase()}
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search…"
          />
        </label>
        <label>
          {page === "dojos" ? "Location" : "Category"}
          <select value={category} onChange={(e) => onCategoryChange(e.target.value)}>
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
        {(search || category) && (
          <button type="button" className="text-link" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    </>
  );
}
