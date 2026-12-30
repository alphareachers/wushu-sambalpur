import { apiRequest } from "./apiClient";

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

export function isBundledFallbackAllowed(): boolean {
  return Boolean(import.meta.env.DEV) || import.meta.env.MODE === "test";
}

async function resolveFallbackItems<T>(
  loadFallback?: () => Promise<readonly T[]>,
): Promise<T[]> {
  if (!loadFallback) return [];
  return [...(await loadFallback())];
}

/**
 * Fetches live records for a public section from the backend API with in-flight deduplication
 * and short memory caching. Sample `data/` fixtures are loaded dynamically only in dev/test;
 * production builds omit them from the bundle and fail cleanly on unreachable backend.
 */
export async function fetchPublicSectionWithFallback<T>(
  section: string,
  loadFallback?: () => Promise<readonly T[]>,
): Promise<T[]> {
  if (typeof window === "undefined" || import.meta.env.MODE === "test") {
    return resolveFallbackItems(loadFallback);
  }

  const cached = sectionCache.get(section);
  if (cached && cached.expiresAt > Date.now()) {
    return [...(cached.items as T[])];
  }

  const pending = inFlightRequests.get(section);
  if (pending) {
    return [...((await pending) as T[])];
  }

  const allowFallback = isBundledFallbackAllowed();
  const request = (async () => {
    try {
      const res = await apiRequest<{ items?: T[] }>(`/content/${section}`, {
        csrf: false,
        timeoutMs: FETCH_TIMEOUT_MS,
      });
      if (!res.ok) {
        if (allowFallback) return resolveFallbackItems(loadFallback);
        throw new Error(`Unable to load ${section} (${res.status || "network error"}).`);
      }
      if (!Array.isArray(res.data.items)) {
        if (allowFallback) return resolveFallbackItems(loadFallback);
        throw new Error(`Unexpected response format while loading ${section}.`);
      }
      const items = res.data.items;
      sectionCache.set(section, { items, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
      return items;
    } catch (err) {
      if (allowFallback) return resolveFallbackItems(loadFallback);
      throw err instanceof Error ? err : new Error(`Unable to reach backend for ${section}.`);
    } finally {
      inFlightRequests.delete(section);
    }
  })();

  inFlightRequests.set(section, request);
  return [...((await request) as T[])];
}
