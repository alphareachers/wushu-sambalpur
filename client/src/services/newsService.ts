import { news } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { sortByDateDesc } from "../shared/utils/dates";
import type { NewsItem } from "../types";
import { resolveRecordMedia } from "./mediaService";

export async function getNews(): Promise<NewsItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return news.map(resolveRecordMedia);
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
