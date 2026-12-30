import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { sortByDateDesc } from "../shared/utils/dates";
import type { NewsItem } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadNewsFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/news").then((m) => m.news)
    : undefined;

export async function getNews(): Promise<NewsItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("news", loadNewsFallback);
  return items.map(resolveRecordMedia);
}

export async function getNewsById(id?: string): Promise<NewsItem | undefined> {
  if (!id) return undefined;
  const items = await getNews();
  return items.find((item) => item.id === id);
}

export async function getNewsSorted(limit?: number): Promise<NewsItem[]> {
  const items = await getNews();
  const sorted = sortByDateDesc(items);
  return typeof limit === "number" ? sorted.slice(0, Math.max(0, limit)) : sorted;
}
