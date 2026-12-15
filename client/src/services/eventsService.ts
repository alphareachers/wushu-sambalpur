import { events } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { EventItem } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { resolveRecordMedia } from "./mediaService";

export async function getEvents(): Promise<EventItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const items = await fetchPublicSectionWithFallback("events", events);
  return items.map(resolveRecordMedia);
}

export async function getEventById(id?: string): Promise<EventItem | undefined> {
  if (!id) return undefined;
  const items = await getEvents();
  return items.find((item) => item.id === id);
}

export async function getUpcomingEvents(limit?: number): Promise<EventItem[]> {
  const items = await getEvents();
  const upcoming = items.filter((event) => event.status === "upcoming");
  return typeof limit === "number" ? upcoming.slice(0, Math.max(0, limit)) : upcoming;
}
