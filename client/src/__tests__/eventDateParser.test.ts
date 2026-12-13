import { describe, expect, it } from "vitest";
import { parseEventDateRange } from "../modules/public/components/events/eventDateParser";
import { formatDate, formatDateRange, sortByDateDesc } from "../shared/utils/dates";

describe("parseEventDateRange", () => {
  it("parses single ISO event dates", () => {
    const range = parseEventDateRange("2027-02-02");
    expect(range).not.toBeNull();
    expect(range?.start.getFullYear()).toBe(2027);
    expect(range?.start.getMonth()).toBe(1);
    expect(range?.start.getDate()).toBe(2);
    expect(range?.end.getDate()).toBe(2);
  });

  it("parses ISO startDate and endDate ranges", () => {
    const range = parseEventDateRange("2027-01-12", "2027-01-20");
    expect(range?.start.getMonth()).toBe(0);
    expect(range?.start.getDate()).toBe(12);
    expect(range?.end.getDate()).toBe(20);
  });

  it("handles cross-month ISO ranges and clamps inverted endDate", () => {
    const range = parseEventDateRange("2027-01-29", "2027-02-02");
    expect(range?.start.getMonth()).toBe(0);
    expect(range?.start.getDate()).toBe(29);
    expect(range?.end.getMonth()).toBe(1);
    expect(range?.end.getDate()).toBe(2);

    const inverted = parseEventDateRange("2027-02-10", "2027-02-05");
    expect(inverted?.end.getDate()).toBe(10);
  });

  it("returns null for empty, non-ISO, or invalid calendar dates", () => {
    expect(parseEventDateRange(undefined)).toBeNull();
    expect(parseEventDateRange("TBA")).toBeNull();
    expect(parseEventDateRange("2026-02-31")).toBeNull();
  });
});

describe("ISO date helpers", () => {
  it("formats single dates and date ranges cleanly", () => {
    expect(formatDate("2026-08-24")).toBe("24 Aug 2026");
    expect(formatDateRange("2027-01-12", "2027-01-20")).toBe("12–20 Jan 2027");
    expect(formatDateRange("2027-01-29", "2027-02-02")).toBe("29 Jan – 02 Feb 2027");
  });

  it("sorts records descending by ISO date without Date.parse", () => {
    const sorted = sortByDateDesc([
      { id: "old", date: "2024-08-01" },
      { id: "new", date: "2026-10-14" },
      { id: "mid", date: "2026-08-24" },
    ]);
    expect(sorted.map((item) => item.id)).toEqual(["new", "mid", "old"]);
  });
});
