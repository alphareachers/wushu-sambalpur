import { describe, expect, it } from "vitest";
import { parseIsoDate } from "../shared/utils/dates";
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

  it("links every gallery album to an existing event and unique media ids", () => {
    const eventIds = new Set(events.map((e) => e.id));
    for (const album of gallery) {
      if (album.eventId) {
        expect(eventIds.has(album.eventId)).toBe(true);
      }
      const mediaIds = album.media.map((media) => media.id);
      expect(mediaIds.every((id) => id.length > 0)).toBe(true);
      expect(new Set(mediaIds).size).toBe(mediaIds.length);
    }
  });

  it("stores ISO YYYY-MM-DD dates across news, events, and gallery albums", () => {
    for (const item of news) {
      expect(parseIsoDate(item.date), `invalid news ISO date: ${item.id}`).not.toBeNull();
    }
    for (const event of events) {
      expect(parseIsoDate(event.startDate), `invalid event startDate: ${event.id}`).not.toBeNull();
      if (event.endDate) {
        expect(parseIsoDate(event.endDate), `invalid event endDate: ${event.id}`).not.toBeNull();
      }
    }
    for (const album of gallery) {
      expect(parseIsoDate(album.date), `invalid gallery ISO date: ${album.id}`).not.toBeNull();
    }
  });

  it("includes extended editorial descriptions, highlights, and facts for every Wushu chapter and discipline", () => {
    for (const origin of wushuOriginTimeline) {
      expect(origin.extendedDescription.length).toBeGreaterThan(40);
      expect(origin.highlights.length).toBeGreaterThan(1);
      expect(origin.facts.length).toBeGreaterThan(1);
    }
    for (const disc of wushuDisciplines) {
      expect(disc.extendedDescription.length).toBeGreaterThan(40);
      expect(disc.highlights.length).toBeGreaterThan(1);
      expect(disc.facts.length).toBeGreaterThan(1);
    }
  });
});
