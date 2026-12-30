import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { getEventStatus } from "../shared/utils/dates";
import type { EventItem } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

const loadEventsFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/events").then((m) => m.events)
    : undefined;

export async function getEvents(): Promise<EventItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("events", loadEventsFallback);
  return items.map((item) => ({
    ...resolveRecordMedia(item),
    status: getEventStatus(item),
  }));
}

export async function getEventById(id?: string): Promise<EventItem | undefined> {
  if (!id) return undefined;
  const items = await getEvents();
  return items.find((item) => item.id === id);
}

export async function getUpcomingEvents(limit?: number): Promise<EventItem[]> {
  const items = await getEvents();
  const upcoming = items.filter((event) => getEventStatus(event) === "upcoming");
  return typeof limit === "number" ? upcoming.slice(0, Math.max(0, limit)) : upcoming;
}
