import { env } from "../config/env";

/**
 * Fetches live records for a public section from the backend API, falling back cleanly
 * to local `data/` fixtures when running tests or offline without a live server.
 */
export async function fetchPublicSectionWithFallback<T>(
  section: string,
  fallback: readonly T[],
): Promise<T[]> {
  if (typeof window === "undefined" || import.meta.env.MODE === "test") {
    return [...fallback];
  }
  try {
    const response = await fetch(`${env.apiBaseUrl}/content/${section}`);
    if (!response.ok) return [...fallback];
    const body = (await response.json()) as { items?: T[] };
    return Array.isArray(body.items) ? body.items : [...fallback];
  } catch {
    return [...fallback];
  }
}
