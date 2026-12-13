import {
  achievementHighlight,
  achievementTierData,
  associationPathway,
  associationPillars,
  associationPrograms,
  associationTimeline,
  associationVisionMission,
  faqs,
  listings,
  medalWinners,
  testimonials,
  wushuDisciplines,
  wushuIndiaOdisha,
  wushuOriginTimeline,
} from "../data";
import type { Entry } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";

/**
 * Vendor-independent content service adapter (SOP 5e).
 * In Milestone 2, swap these methods to fetch from `/api/...` without changing page components.
 */
export const contentService = {
  getListings(group: string): Entry[] {
    if (!hasPermission(visitorSubject, "public.view")) return [];
    return listings[group] ?? [];
  },
  getEntryById(group: string, id?: string): Entry | undefined {
    if (!id || !hasPermission(visitorSubject, "public.view")) return undefined;
    return (listings[group] ?? []).find((item) => item.id === id);
  },
  getNewsSorted(limit?: number): Entry[] {
    const sorted = [...this.getListings("news")].sort(
      (a, b) => Date.parse(b.date ?? "") - Date.parse(a.date ?? ""),
    );
    return typeof limit === "number" ? sorted.slice(0, Math.max(0, limit)) : sorted;
  },
  getUpcomingEvents(limit?: number): Entry[] {
    const upcoming = this.getListings("events").filter((event) => event.status === "upcoming");
    return typeof limit === "number" ? upcoming.slice(0, Math.max(0, limit)) : upcoming;
  },
  getMedalWinners: () => medalWinners,
  getAchievementTiers: () => achievementTierData,
  getAchievementHighlight: () => achievementHighlight,
  getAboutContent: () => ({
    pillars: associationPillars,
    visionMission: associationVisionMission,
    timeline: associationTimeline,
    programs: associationPrograms,
    pathway: associationPathway,
    testimonials,
    faqs,
  }),
  getWushuContent: () => ({
    origins: wushuOriginTimeline,
    disciplines: wushuDisciplines,
    indiaOdisha: wushuIndiaOdisha,
  }),
};
