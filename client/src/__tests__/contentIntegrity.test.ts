import { describe, expect, it } from "vitest";
import { listings, medalWinners, news } from "../data";

describe("domain content integrity", () => {
  it("derives medalWinners directly from news dispatches", () => {
    const expectedCount = news.reduce((sum, item) => sum + (item.medals?.length ?? 0), 0);
    expect(medalWinners.length).toBe(expectedCount);
    expect(listings.achievements.length).toBe(expectedCount);
  });

  it("maintains unique IDs within every listing group", () => {
    for (const [group, entries] of Object.entries(listings)) {
      const ids = entries.map((e) => e.id);
      expect(new Set(ids).size, `duplicate IDs found in ${group}`).toBe(ids.length);
    }
  });

  it("links every gallery album to an existing event", () => {
    const eventIds = new Set(listings.events.map((e) => e.id));
    for (const album of listings.gallery) {
      if (album.eventId) {
        expect(eventIds.has(album.eventId)).toBe(true);
      }
    }
  });
});
