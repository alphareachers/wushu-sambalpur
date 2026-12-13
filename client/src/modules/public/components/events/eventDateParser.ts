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

export const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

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

/** Parse single dates ("Feb 02, 2027") and ranges ("Jan 12–20, 2027" or "Jan 29 – Feb 02, 2027"). */
export function parseEventDateRange(dateText?: string): { start: Date; end: Date } | null {
  if (!dateText) return null;
  const clean = dateText.trim();

  const sameMonthRange = clean.match(/^([A-Za-z]+)\s+(\d{1,2})\s*[–-]\s*(\d{1,2}),?\s*(\d{4})$/);
  if (sameMonthRange) {
    const m = MONTH_INDEX[sameMonthRange[1].toLowerCase()];
    const d1 = Number(sameMonthRange[2]);
    const d2 = Number(sameMonthRange[3]);
    const y = Number(sameMonthRange[4]);
    if (m !== undefined) {
      return { start: makeLocalDate(y, m, d1), end: makeLocalDate(y, m, Math.max(d1, d2)) };
    }
  }

  const crossMonthRange = clean.match(
    /^([A-Za-z]+)\s+(\d{1,2})\s*[–-]\s*([A-Za-z]+)\s+(\d{1,2}),?\s*(\d{4})$/,
  );
  if (crossMonthRange) {
    const m1 = MONTH_INDEX[crossMonthRange[1].toLowerCase()];
    const d1 = Number(crossMonthRange[2]);
    const m2 = MONTH_INDEX[crossMonthRange[3].toLowerCase()];
    const d2 = Number(crossMonthRange[4]);
    const y = Number(crossMonthRange[5]);
    if (m1 !== undefined && m2 !== undefined) {
      return { start: makeLocalDate(y, m1, d1), end: makeLocalDate(y, m2, d2) };
    }
  }

  const parsedMs = Date.parse(clean);
  if (!Number.isNaN(parsedMs)) {
    const parsed = new Date(parsedMs);
    const local = makeLocalDate(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    return { start: local, end: local };
  }
  return null;
}
