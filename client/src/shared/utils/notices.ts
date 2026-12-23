import type { EventItem, NewsItem, NoticeDisplayMode } from "../../types";
import { getEventStatus, sortByDateDesc } from "./dates";

export function getNoticeMode(item: { noticeDisplay?: NoticeDisplayMode }): NoticeDisplayMode {
  return item.noticeDisplay === "show" || item.noticeDisplay === "hide"
    ? item.noticeDisplay
    : "auto";
}

function mergePinnedWithAuto<T extends { id: string; noticeDisplay?: NoticeDisplayMode }>(
  sorted: readonly T[],
  limit: number,
): T[] {
  const pinned = sorted.filter((item) => getNoticeMode(item) === "show");
  const autoEligible = sorted.filter((item) => getNoticeMode(item) === "auto");
  const autoTop = autoEligible.slice(0, Math.max(0, limit));

  const seen = new Set<string>();
  const combined: T[] = [];
  for (const entry of [...pinned, ...autoTop]) {
    if (!seen.has(entry.id)) {
      seen.add(entry.id);
      combined.push(entry);
    }
  }
  return combined;
}

/**
 * Selects news items for the public Notice section:
 * any admin-pinned (`"show"`) items plus the top `limit` newest `"auto"` items,
 * excluding items marked `"hide"`.
 */
export function selectNoticeNews(items: readonly NewsItem[], limit = 3): NewsItem[] {
  const sorted = sortByDateDesc(items);
  return mergePinnedWithAuto(sorted, limit);
}

/**
 * Sorts events for notices with nearest upcoming events first (startDate asc),
 * followed by most recent past events (startDate desc) as fallback.
 */
export function sortEventsForNotices(items: readonly EventItem[]): EventItem[] {
  const upcoming = items
    .filter((event) => getEventStatus(event) === "upcoming")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = items
    .filter((event) => getEventStatus(event) !== "upcoming")
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  return [...upcoming, ...past];
}

/**
 * Selects event items for the public Notice section:
 * any admin-pinned (`"show"`) items plus the top `limit` `"auto"` events,
 * excluding items marked `"hide"`.
 */
export function selectNoticeEvents(items: readonly EventItem[], limit = 3): EventItem[] {
  const sorted = sortEventsForNotices(items);
  return mergePinnedWithAuto(sorted, limit);
}
