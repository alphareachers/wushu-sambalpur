const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse an ISO `YYYY-MM-DD` string into a local Date, returning `null` for invalid calendar dates. */
export function parseIsoDate(iso?: string): Date | null {
  if (!iso) return null;
  const match = iso.trim().match(ISO_DATE_RE);
  if (!match) return null;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const candidate = new Date(year, monthIndex, day);

  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== monthIndex ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

/** Format an ISO `YYYY-MM-DD` date string into display text like `"24 Aug 2026"`. */
export function formatDate(iso?: string): string {
  if (!iso) return "";
  const parsed = parseIsoDate(iso);
  if (!parsed) return iso;
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS[parsed.getMonth()];
  return `${day} ${month} ${parsed.getFullYear()}`;
}

/** Format a single ISO date or a `startDate`/`endDate` pair for cards and event summaries. */
export function formatDateRange(startDate?: string, endDate?: string): string {
  if (!startDate) return "";
  const start = parseIsoDate(startDate);
  if (!start) return startDate;

  if (!endDate || endDate === startDate) {
    return formatDate(startDate);
  }

  const end = parseIsoDate(endDate);
  if (!end) return formatDate(startDate);

  const d1 = String(start.getDate()).padStart(2, "0");
  const d2 = String(end.getDate()).padStart(2, "0");
  const m1 = SHORT_MONTHS[start.getMonth()];
  const m2 = SHORT_MONTHS[end.getMonth()];
  const y1 = start.getFullYear();
  const y2 = end.getFullYear();

  if (y1 === y2 && start.getMonth() === end.getMonth()) {
    return `${d1}–${d2} ${m1} ${y1}`;
  }
  if (y1 === y2) {
    return `${d1} ${m1} – ${d2} ${m2} ${y1}`;
  }
  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}

/** Format either a single `date` record or an event `startDate`/`endDate` range. */
export function formatRecordDate(record: {
  date?: string;
  startDate?: string;
  endDate?: string;
}): string {
  if (record.startDate) return formatDateRange(record.startDate, record.endDate);
  return formatDate(record.date);
}

/** Format a local Date as `YYYY-MM-DD`. */
export function toLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Dynamically compute whether an event is upcoming or past based on endDate (or startDate). */
export function getEventStatus(
  event: { startDate?: string; endDate?: string },
  referenceDate = new Date(),
): "upcoming" | "past" {
  const todayIso = toLocalIsoDate(referenceDate);
  const effectiveEnd = (event.endDate || event.startDate || "").trim();
  if (!effectiveEnd) return "upcoming";
  return effectiveEnd >= todayIso ? "upcoming" : "past";
}

/** Return a new array sorted descending by ISO `date` or `startDate`. */
export function sortByDateDesc<T extends { date?: string; startDate?: string }>(
  items: readonly T[],
): T[] {
  return [...items].sort((a, b) => {
    const dateA = a.date ?? a.startDate ?? "";
    const dateB = b.date ?? b.startDate ?? "";
    return dateB.localeCompare(dateA);
  });
}
