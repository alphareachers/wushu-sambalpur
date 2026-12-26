import { env } from "../config/env";

const CLIENT_CACHE_TTL_MS = 30 * 1000;
const FETCH_TIMEOUT_MS = 20000;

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

/**
 * Fetches live records for a public section from the backend API with in-flight deduplication
 * and short memory caching. Bundled `data/` fallbacks are only used in dev/test; production throws
 * so pages display their error + Try Again state instead of stale/deleted fixtures.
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

  const allowFallback = isBundledFallbackAllowed();
  const request = (async () => {
    try {
      const signal =
        typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
          ? AbortSignal.timeout(FETCH_TIMEOUT_MS)
          : undefined;
      const response = await fetch(`${env.apiBaseUrl}/content/${section}`, { signal });
      if (!response.ok) {
        if (allowFallback) return [...fallback];
        throw new Error(`Unable to load ${section} (${response.status}).`);
      }
      const body = (await response.json()) as { items?: T[] };
      if (!Array.isArray(body.items)) {
        if (allowFallback) return [...fallback];
        throw new Error(`Unexpected response format while loading ${section}.`);
      }
      const items = body.items;
      sectionCache.set(section, { items, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
      return items;
    } catch (err) {
      if (allowFallback) return [...fallback];
      throw err instanceof Error ? err : new Error(`Unable to reach backend for ${section}.`);
    } finally {
      inFlightRequests.delete(section);
    }
  })();

  inFlightRequests.set(section, request);
  return [...((await request) as T[])];
}
