import { describe, expect, it } from "vitest";
import {
  associationPathway,
  associationPillars,
  associationPrograms,
  associationTimeline,
  associationVisionMission,
  events,
  faqs,
  gallery,
  listings,
  medalWinners,
  news,
  testimonials,
  wushuDisciplines,
  wushuIndiaOdisha,
  wushuOriginTimeline,
} from "../data";

describe("domain content integrity", () => {
  it("derives medalWinners directly from news dispatches", () => {
    const expectedCount = news.reduce((sum, item) => sum + (item.medals?.length ?? 0), 0);
    expect(medalWinners.length).toBe(expectedCount);
    expect(listings.achievements.length).toBe(expectedCount);
  });

  it("maintains unique IDs within every listing group and static section list", () => {
    for (const [group, entries] of Object.entries(listings)) {
      const ids = entries.map((e) => e.id);
      expect(new Set(ids).size, `duplicate IDs found in ${group}`).toBe(ids.length);
    }

    const staticCollections = {
      faqs,
      pillars: associationPillars,
      values: associationVisionMission.values,
      timeline: associationTimeline,
      programs: associationPrograms,
      pathway: associationPathway,
      origins: wushuOriginTimeline,
      disciplines: wushuDisciplines,
      indiaOdisha: wushuIndiaOdisha,
      testimonials,
    };

    for (const [name, records] of Object.entries(staticCollections)) {
      const ids = records.map((item) => item.id);
      expect(
        ids.every((id) => id.length > 0),
        `missing ID in ${name}`,
      ).toBe(true);
      expect(new Set(ids).size, `duplicate IDs found in ${name}`).toBe(ids.length);
    }
  });

  it("links every gallery album to an existing event", () => {
    const eventIds = new Set(events.map((e) => e.id));
    for (const album of gallery) {
      if (album.eventId) {
        expect(eventIds.has(album.eventId)).toBe(true);
      }
    }
  });
});
