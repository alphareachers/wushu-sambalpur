import { useMemo, useState } from "react";
import type { Permission, RegistryPermission } from "../../../types";

export interface PermissionPickerGridProps {
  categories: readonly string[];
  permissions: readonly RegistryPermission[];
  selected: readonly Permission[];
  disabled?: boolean;
  onChange: (next: Permission[]) => void;
}

export default function PermissionPickerGrid({
  categories,
  permissions,
  selected,
  disabled = false,
  onChange,
}: PermissionPickerGridProps) {
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const selectedSet = useMemo(() => new Set<Permission>(selected), [selected]);
  const visibleSelectedCount = useMemo(
    () => permissions.filter((perm) => selectedSet.has(perm.id)).length,
    [permissions, selectedSet],
  );

  const filteredByCategory = useMemo(() => {
    const term = search.trim().toLowerCase();
    const groups = new Map<string, RegistryPermission[]>();
    for (const cat of categories) {
      groups.set(cat, []);
    }
    for (const perm of permissions) {
      if (
        term &&
        !perm.name.toLowerCase().includes(term) &&
        !perm.id.toLowerCase().includes(term) &&
        !perm.description.toLowerCase().includes(term) &&
        !perm.category.toLowerCase().includes(term)
      ) {
        continue;
      }
      const bucket = groups.get(perm.category) || [];
      bucket.push(perm);
      groups.set(perm.category, bucket);
    }
    return [...groups.entries()].filter(([, list]) => list.length > 0);
  }, [categories, permissions, search]);

  function toggleOne(permId: Permission) {
    if (disabled) return;
    const next = new Set(selectedSet);
    if (next.has(permId)) {
      next.delete(permId);
    } else {
      next.add(permId);
    }
    onChange([...next]);
  }

  function selectAllGlobal() {
    if (disabled) return;
    onChange(permissions.map((p) => p.id));
  }

  function deselectAllGlobal() {
    if (disabled) return;
    onChange([]);
  }

  function setCategorySelection(list: readonly RegistryPermission[], checked: boolean) {
    if (disabled) return;
    const next = new Set(selectedSet);
    for (const item of list) {
      if (checked) next.add(item.id);
      else next.delete(item.id);
    }
    onChange([...next]);
  }

  function toggleCategoryExpand(category: string) {
    setCollapsed((prev) => ({ ...prev, [category]: !prev[category] }));
  }

  return (
    <div className="perm-picker-wrap">
      <div className="perm-picker-toolbar">
        <input
          type="search"
          name="rbac-permission-filter"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search permissions (e.g. news, events, media, dojos)…"
          aria-label="Search permissions"
        />
        <span className="rbac-tag-chip perm-count-chip">
          {visibleSelectedCount} / {permissions.length} selected
        </span>
        {!disabled && (
          <div className="perm-bulk-actions">
            <button type="button" className="btn outline btn-sm" onClick={selectAllGlobal}>
              Select All
            </button>
            <button type="button" className="btn outline btn-sm" onClick={deselectAllGlobal}>
              Deselect All
            </button>
          </div>
        )}
      </div>

      {filteredByCategory.length === 0 ? (
        <p className="muted">No permissions match "{search}".</p>
      ) : (
        <div className="perm-categories-list">
          {filteredByCategory.map(([category, items]) => {
            const isCollapsed = Boolean(collapsed[category]);
            const catSelectedCount = items.filter((i) => selectedSet.has(i.id)).length;
            const allInCat = catSelectedCount === items.length;
            return (
              <div key={category} className="perm-category-card">
                <div className="perm-category-header">
                  <button
                    type="button"
                    className="perm-cat-toggle"
                    onClick={() => toggleCategoryExpand(category)}
                    aria-expanded={!isCollapsed}
                  >
                    <span>{isCollapsed ? "▶" : "▼"}</span>
                    <strong>{category}</strong>
                    <span className="muted">
                      ({catSelectedCount}/{items.length})
                    </span>
                  </button>
                  {!disabled && (
                    <div className="perm-bulk-actions">
                      <button
                        type="button"
                        className="btn outline btn-sm"
                        disabled={allInCat}
                        onClick={() => setCategorySelection(items, true)}
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        className="btn outline btn-sm"
                        disabled={catSelectedCount === 0}
                        onClick={() => setCategorySelection(items, false)}
                      >
                        Deselect All
                      </button>
                    </div>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="perm-items-grid">
                    {items.map((perm) => {
                      const checked = selectedSet.has(perm.id);
                      const inputId = `perm-check-${perm.id.replace(/[^a-z0-9]/gi, "-")}`;
                      return (
                        <div
                          key={perm.id}
                          className={checked ? "perm-checkbox-row is-checked" : "perm-checkbox-row"}
                        >
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggleOne(perm.id)}
                          />
                          <label htmlFor={inputId}>
                            <span className="perm-checkbox-title">
                              <span>{perm.name}</span>
                              <code>{perm.id}</code>
                            </span>
                            <span className="perm-checkbox-desc">{perm.description}</span>
                          </label>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
