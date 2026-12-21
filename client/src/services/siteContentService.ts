import {
  aboutPageContent,
  associationPathway,
  associationPillars,
  associationPrograms,
  associationTimeline,
  associationVisionMission,
  enquiryTopics,
  faqs,
  homeContent,
  privacyContent,
  siteContact,
  sponsorsData,
  testimonials,
  wushuDisciplines,
  wushuIndiaOdisha,
  wushuOriginTimeline,
} from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type {
  AboutContentData,
  AboutPageContentData,
  ContentArea,
  ContentRecord,
  EnquiryTopic,
  Faq,
  HomeContentData,
  PrivacyPolicyData,
  SiteContactData,
  SponsorData,
  WushuContentData,
} from "../types";
import { getAchievementById } from "./achievementsService";
import { fetchPublicSectionWithFallback } from "./contentApiClient";
import { getDojoById } from "./dojosService";
import { getEventById } from "./eventsService";
import { getGalleryAlbumById } from "./galleryService";
import { getImageUrl, resolveMedia } from "./mediaService";
import { getMemberById } from "./membersService";
import { getNewsById } from "./newsService";
import { getRecognitionById } from "./recognitionsService";

const entryFinders: Record<ContentArea, (id?: string) => Promise<ContentRecord | undefined>> = {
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

export async function getFaqs(): Promise<Faq[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return fetchPublicSectionWithFallback("faqs", faqs);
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
    disciplines: wushuDisciplines.map((disc) => ({
      ...disc,
      image: resolveMedia(disc.image),
    })),
    indiaOdisha: wushuIndiaOdisha,
  };
}

export async function getHomeContent(): Promise<HomeContentData> {
  return homeContent;
}

export async function getAboutPageContent(): Promise<AboutPageContentData> {
  return aboutPageContent;
}

export async function getSponsors(): Promise<SponsorData> {
  return {
    ...sponsorsData,
    image: getImageUrl(sponsorsData.image),
  };
}

export async function getSiteContact(): Promise<SiteContactData> {
  return siteContact;
}

export async function getPrivacyPolicyContent(): Promise<PrivacyPolicyData> {
  return privacyContent;
}

export async function getEnquiryTopics(): Promise<EnquiryTopic[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return enquiryTopics;
}

export async function getEntryById(
  group: ContentArea,
  id?: string,
): Promise<ContentRecord | undefined> {
  if (!id || !hasPermission(visitorSubject, "public.view")) return undefined;
  if (!Object.prototype.hasOwnProperty.call(entryFinders, group)) return undefined;
  return entryFinders[group](id);
}
