import { env } from "../config/env";

const CLIENT_CACHE_TTL_MS = 30 * 1000;
const FETCH_TIMEOUT_MS = 4500;

const sectionCache = new Map<string, { items: unknown[]; expiresAt: number }>();
const inFlightRequests = new Map<string, Promise<unknown[]>>();

export function invalidatePublicSectionCache(section?: string): void {
  if (section) {
    sectionCache.delete(section);
    return;
  }
  sectionCache.clear();
}

/**
 * Fetches live records for a public section from the backend API with in-flight deduplication
 * and short memory caching, falling back cleanly to local `data/` fixtures when offline/test.
 */
export async function fetchPublicSectionWithFallback<T>(
  section: string,
  fallback: readonly T[],
): Promise<T[]> {
  if (typeof window === "undefined" || import.meta.env.MODE === "test") {
    return [...fallback];
  }

  const cached = sectionCache.get(section);
  if (cached && cached.expiresAt > Date.now()) {
    return [...(cached.items as T[])];
  }

  const pending = inFlightRequests.get(section);
  if (pending) {
    return [...((await pending) as T[])];
  }

  const request = (async () => {
    try {
      const signal =
        typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
          ? AbortSignal.timeout(FETCH_TIMEOUT_MS)
          : undefined;
      const response = await fetch(`${env.apiBaseUrl}/content/${section}`, { signal });
      if (!response.ok) return [...fallback];
      const body = (await response.json()) as { items?: T[] };
      const items = Array.isArray(body.items) ? body.items : [...fallback];
      sectionCache.set(section, { items, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
      return items;
    } catch {
      return [...fallback];
    } finally {
      inFlightRequests.delete(section);
    }
  })();

  inFlightRequests.set(section, request);
  return [...((await request) as T[])];
}
