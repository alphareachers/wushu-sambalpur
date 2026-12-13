import { parseIsoDate } from "../../../../shared/utils/dates";
import type { EventItem } from "../../../../types";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type ParsedEvent = {
  event: EventItem;
  start: Date;
  end: Date;
  startKey: number;
  endKey: number;
};

export function dayKey(date: Date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

export function makeLocalDate(year: number, monthIndex: number, day: number) {
  return new Date(year, monthIndex, day);
}

/** Parse ISO `startDate` and optional `endDate` (`YYYY-MM-DD`) for calendar placement. */
export function parseEventDateRange(
  startDate?: string,
  endDate?: string,
): { start: Date; end: Date } | null {
  const start = parseIsoDate(startDate);
  if (!start) return null;

  const parsedEnd = parseIsoDate(endDate);
  const end = parsedEnd && dayKey(parsedEnd) >= dayKey(start) ? parsedEnd : start;
  return { start, end };
}
