/** Converts a route key or relative path (e.g. `"home"`, `"events/upcoming"`) into a root-relative path. */
export const routePath = (path: string) => {
  const clean = path.replace(/^\/+/, "");
  return !clean || clean === "home" ? "/" : `/${clean}`;
};

/** Extracts the top-level page key from a pathname (e.g. `"/news/id"` -> `"news"`, `"/"` -> `"home"`). */
export const pageKeyFromPathname = (pathname: string) => {
  const first = pathname.split("/").filter(Boolean)[0];
  return first || "home";
};

export const gridCount = (count: number) =>
  count <= 1 ? "1" : count === 2 || count === 4 ? "2" : "3";

/** Returns an updated copy of URLSearchParams with empty values removed. */
export function nextFilterSearchParams(
  current: URLSearchParams,
  updates: Record<string, string | null>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(updates)) {
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
  }
  return next;
}

/** Checks whether every whitespace-separated search term matches across any provided field. */
export function matchesSearchQuery(query: string, fields: Array<string | undefined>): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = fields.filter(Boolean).join(" ").toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}
