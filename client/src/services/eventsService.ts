import { events } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { Entry } from "../types";

export async function getEvents(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return events;
}

export async function getEventById(id?: string): Promise<Entry | undefined> {
  if (!id) return undefined;
  const items = await getEvents();
  return items.find((item) => item.id === id);
}

export async function getUpcomingEvents(limit?: number): Promise<Entry[]> {
  const items = await getEvents();
  const upcoming = items.filter((event) => event.status === "upcoming");
  return typeof limit === "number" ? upcoming.slice(0, Math.max(0, limit)) : upcoming;
}
