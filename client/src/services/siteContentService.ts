import { sponsorSettings, tickerSettings } from "../config/siteSettings";
import { associationPathway } from "../data/about/pathway";
import { associationPillars } from "../data/about/pillars";
import { associationPrograms } from "../data/about/programmes";
import { associationTimeline } from "../data/about/timeline";
import { associationVisionMission } from "../data/about/visionMission";
import { aboutPageContent } from "../data/aboutContent";
import { enquiryTopics } from "../data/enquiryTopics";
import { homeContent } from "../data/homeContent";
import { privacyContent } from "../data/privacyContent";
import { siteContact } from "../data/siteContact";
import { sponsorsData } from "../data/sponsors";
import { wushuDisciplines, wushuIndiaOdisha, wushuOriginTimeline } from "../data/wushu";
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
  PublicSiteSettingsData,
  SiteContactData,
  SponsorData,
  WushuContentData,
} from "../types";
import { getAchievementById } from "./achievementsService";
import { apiRequest } from "./apiClient";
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
    testimonials: [],
    faqs: [],
  };
}

const loadFaqsFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/about/faqs").then((m) => m.faqs)
    : undefined;

export async function getFaqs(): Promise<Faq[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return fetchPublicSectionWithFallback("faqs", loadFaqsFallback);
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

const SETTINGS_CACHE_TTL_MS = 30 * 1000;
let publicSettingsCache: { data: PublicSiteSettingsData; expiresAt: number } | null = null;

function buildFallbackSiteSettings(): PublicSiteSettingsData {
  return {
    tickerEnabled: tickerSettings.enabled,
    tickerLabel: tickerSettings.label,
    sponsorBarEnabled: sponsorSettings.enabled,
    sponsorPages: sponsorSettings.enabled ? ["home"] : [],
    contactPhone: siteContact.phoneDisplay,
    contactEmail: siteContact.email,
    officeAddress: siteContact.shortAddress,
  };
}

export function invalidatePublicSiteSettingsCache(): void {
  publicSettingsCache = null;
}

export function isSponsorVisibleOnPage(
  settings: Pick<PublicSiteSettingsData, "sponsorBarEnabled" | "sponsorPages"> | null | undefined,
  page: string,
): boolean {
  if (!settings || !settings.sponsorBarEnabled) return false;
  return Array.isArray(settings.sponsorPages) && settings.sponsorPages.includes(page);
}

export async function getPublicSiteSettings(): Promise<PublicSiteSettingsData> {
  const fallback = buildFallbackSiteSettings();
  if (typeof window === "undefined" || import.meta.env.MODE === "test") {
    return fallback;
  }

  if (publicSettingsCache && publicSettingsCache.expiresAt > Date.now()) {
    return {
      ...publicSettingsCache.data,
      sponsorPages: [...publicSettingsCache.data.sponsorPages],
    };
  }

  const res = await apiRequest<{ settings?: Partial<PublicSiteSettingsData> }>(
    "/content/settings",
    { csrf: false, timeoutMs: 4500 },
  );
  if (!res.ok) return fallback;
  const body = res.data;
  const merged: PublicSiteSettingsData = {
    tickerEnabled:
      typeof body.settings?.tickerEnabled === "boolean"
        ? body.settings.tickerEnabled
        : fallback.tickerEnabled,
    tickerLabel:
      typeof body.settings?.tickerLabel === "string" && body.settings.tickerLabel.trim()
        ? body.settings.tickerLabel.trim()
        : fallback.tickerLabel,
    sponsorBarEnabled:
      typeof body.settings?.sponsorBarEnabled === "boolean"
        ? body.settings.sponsorBarEnabled
        : fallback.sponsorBarEnabled,
    sponsorPages: Array.isArray(body.settings?.sponsorPages)
      ? body.settings.sponsorPages.filter((p): p is string => typeof p === "string")
      : fallback.sponsorPages,
    contactPhone:
      typeof body.settings?.contactPhone === "string"
        ? body.settings.contactPhone
        : fallback.contactPhone,
    contactEmail:
      typeof body.settings?.contactEmail === "string"
        ? body.settings.contactEmail
        : fallback.contactEmail,
    officeAddress:
      typeof body.settings?.officeAddress === "string"
        ? body.settings.officeAddress
        : fallback.officeAddress,
  };
  publicSettingsCache = {
    data: { ...merged, sponsorPages: [...merged.sponsorPages] },
    expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS,
  };
  return merged;
}

export async function getSponsors(): Promise<SponsorData> {
  return {
    ...sponsorsData,
    image: getImageUrl(sponsorsData.image),
  };
}

function buildPhoneHref(phoneDisplay: string, fallbackHref: string): string {
  const cleaned = phoneDisplay.replace(/[^+\d]/g, "");
  return cleaned.length >= 7 ? cleaned : fallbackHref;
}

export async function getSiteContact(): Promise<SiteContactData> {
  const live = await getPublicSiteSettings();
  const phoneDisplay = live.contactPhone.trim() || siteContact.phoneDisplay;
  const email = live.contactEmail.trim() || siteContact.email;
  const shortAddress = live.officeAddress.trim() || siteContact.shortAddress;
  const encodedAddr = encodeURIComponent(shortAddress);
  const customMap = live.officeAddress.trim() && shortAddress !== siteContact.shortAddress;
  return {
    ...siteContact,
    phoneDisplay,
    phoneHref: buildPhoneHref(phoneDisplay, siteContact.phoneHref),
    email,
    shortAddress,
    ...(customMap
      ? {
          mapExternalUrl: `https://maps.google.com/?q=${encodedAddr}`,
          mapEmbedUrl: `https://maps.google.com/maps?q=${encodedAddr}&t=&z=14&ie=UTF8&iwloc=&output=embed`,
        }
      : {}),
  };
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
