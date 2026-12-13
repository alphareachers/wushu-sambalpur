import {
  associationPathway,
  associationPillars,
  associationPrograms,
  associationTimeline,
  associationVisionMission,
  faqs,
  testimonials,
  wushuDisciplines,
  wushuIndiaOdisha,
  wushuOriginTimeline,
} from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { AboutContentData, Entry, WushuContentData } from "../types";
import { getAchievementById } from "./achievementsService";
import { getDojoById } from "./dojosService";
import { getEventById } from "./eventsService";
import { getGalleryAlbumById } from "./galleryService";
import { getMemberById } from "./membersService";
import { getNewsById } from "./newsService";
import { getRecognitionById } from "./recognitionsService";

const entryFinders: Record<string, (id?: string) => Promise<Entry | undefined>> = {
  news: getNewsById,
  events: getEventById,
  gallery: getGalleryAlbumById,
  achievements: getAchievementById,
  dojos: getDojoById,
  members: getMemberById,
  recognitions: getRecognitionById,
};

export async function getAboutContent(): Promise<AboutContentData> {
  if (!hasPermission(visitorSubject, "public.view")) {
    return {
      pillars: [],
      visionMission: associationVisionMission,
      timeline: [],
      programs: [],
      pathway: [],
      testimonials: [],
      faqs: [],
    };
  }
  return {
    pillars: associationPillars,
    visionMission: associationVisionMission,
    timeline: associationTimeline,
    programs: associationPrograms,
    pathway: associationPathway,
    testimonials,
    faqs,
  };
}

export async function getFaqs(): Promise<[string, string][]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return faqs;
}

export async function getWushuContent(): Promise<WushuContentData> {
  if (!hasPermission(visitorSubject, "public.view")) {
    return {
      origins: [],
      disciplines: [],
      indiaOdisha: [],
    };
  }
  return {
    origins: wushuOriginTimeline,
    disciplines: wushuDisciplines,
    indiaOdisha: wushuIndiaOdisha,
  };
}

export async function getEntryById(group: string, id?: string): Promise<Entry | undefined> {
  if (!id || !hasPermission(visitorSubject, "public.view")) return undefined;
  const finder = entryFinders[group];
  return finder ? finder(id) : undefined;
}
