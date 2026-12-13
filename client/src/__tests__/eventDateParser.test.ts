import { describe, expect, it } from "vitest";
import { parseEventDateRange } from "../modules/public/components/events/eventDateParser";

describe("parseEventDateRange", () => {
  it("parses single event dates", () => {
    const range = parseEventDateRange("Feb 02, 2027");
    expect(range).not.toBeNull();
    expect(range?.start.getFullYear()).toBe(2027);
    expect(range?.start.getMonth()).toBe(1);
    expect(range?.start.getDate()).toBe(2);
    expect(range?.end.getDate()).toBe(2);
  });

  it("parses same-month ranges with en-dash", () => {
    const range = parseEventDateRange("Jan 12–20, 2027");
    expect(range?.start.getMonth()).toBe(0);
    expect(range?.start.getDate()).toBe(12);
    expect(range?.end.getDate()).toBe(20);
  });

  it("parses cross-month ranges", () => {
    const range = parseEventDateRange("Jan 29 – Feb 02, 2027");
    expect(range?.start.getMonth()).toBe(0);
    expect(range?.start.getDate()).toBe(29);
    expect(range?.end.getMonth()).toBe(1);
    expect(range?.end.getDate()).toBe(2);
  });

  it("returns null for empty or invalid date text", () => {
    expect(parseEventDateRange(undefined)).toBeNull();
    expect(parseEventDateRange("TBA")).toBeNull();
  });
});
