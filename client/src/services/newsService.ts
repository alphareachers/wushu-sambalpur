import { news } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { NewsItem } from "../types";

export async function getNews(): Promise<NewsItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return news;
}

export async function getNewsById(id?: string): Promise<NewsItem | undefined> {
  if (!id) return undefined;
  const items = await getNews();
  return items.find((item) => item.id === id);
}

export async function getNewsSorted(limit?: number): Promise<NewsItem[]> {
  const items = await getNews();
  const sorted = [...items].sort((a, b) => Date.parse(b.date ?? "") - Date.parse(a.date ?? ""));
  return typeof limit === "number" ? sorted.slice(0, Math.max(0, limit)) : sorted;
}
