import { useState } from "react";

export const DEFAULT_SECTION_LIMIT = 3;

export function sliceSectionItems<T>(
  items: readonly T[],
  expanded: boolean,
  limit = DEFAULT_SECTION_LIMIT,
): { visible: readonly T[]; remaining: number; hasMore: boolean } {
  const safeLimit = Math.max(1, limit);
  const hasMore = items.length > safeLimit;
  const visible = expanded || !hasMore ? items : items.slice(0, safeLimit);
  const remaining = Math.max(0, items.length - visible.length);
  return { visible, remaining, hasMore };
}

export function useViewMore<T>(items: readonly T[], limit = DEFAULT_SECTION_LIMIT) {
  const [expanded, setExpanded] = useState(false);
  const { visible, remaining, hasMore } = sliceSectionItems(items, expanded, limit);

  function toggle() {
    setExpanded((prev) => !prev);
  }

  return { visible, remaining, hasMore, expanded, toggle };
}

type ViewMoreButtonProps = {
  hasMore: boolean;
  expanded: boolean;
  remaining: number;
  label?: string;
  onToggle: () => void;
};

export function ViewMoreButton({
  hasMore,
  expanded,
  remaining,
  label = "items",
  onToggle,
}: ViewMoreButtonProps) {
  if (!hasMore) return null;

  return (
    <div className="center-cta">
      <button type="button" className="btn outline" aria-expanded={expanded} onClick={onToggle}>
        {expanded ? `Show Fewer ${label} ↑` : `View More (${remaining} more) ↓`}
      </button>
    </div>
  );
}
