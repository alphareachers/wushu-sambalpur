export type Media = {
  src: string;
  alt: string;
  kind: "photo" | "video";
  captions?: string;
};

export type MedalTier = "International" | "National" | "State";

export type MedalRecord = {
  athlete: string;
  medal: "Gold" | "Silver" | "Bronze";
  tier: MedalTier;
  event?: string;
  trainingCentre?: string;
  coach?: string;
  year?: string;
};

export type Entry = {
  id: string;
  title: string;
  category?: string;
  status?: "upcoming" | "past";
  registration?: boolean;
  type?: "photos" | "videos";
  image?: Media;
  date?: string;
  venue?: string;
  locality?: string;
  location?: string;
  instructor?: string;
  contact?: string;
  training?: string;
  summary?: string;
  body?: string;
  athlete?: string;
  competition?: string;
  year?: string;
  position?: string;
  designation?: string;
  reportsTo?: string;
  bio?: string;
  documentUrl?: string;
  eventId?: string;
  albumId?: string;
  media?: Media[];
  subEvents?: Entry[];
  medals?: MedalRecord[];
};

export type MedalWinner = {
  id: string;
  athlete: string;
  medal: "Gold" | "Silver" | "Bronze";
  tier: MedalTier;
  event: string;
  trainingCentre: string;
  coach: string;
  year: string;
};

export type AchievementTierSummary = {
  tier: MedalTier;
  subtitle: string;
  theme: "intl" | "nat" | "state";
  image: string;
  imageAlt: string;
  gold: number;
  silver: number;
  bronze: number;
};

export type AchievementHighlight = {
  eyebrow: string;
  headline: string;
  medalSummary: string;
  subSummary: string;
  event: string;
  date: string;
  venue: string;
  organisedBy: string;
  image: Media;
};

export type AboutPillar = {
  number: string;
  title: string;
  body: string;
};

export type VisionMissionValue = {
  code: string;
  name: string;
  detail: string;
};

export type VisionMissionBlock = {
  eyebrow: string;
  title: string;
  body: string;
};

export type AboutVisionMission = {
  vision: VisionMissionBlock;
  mission: VisionMissionBlock;
  values: VisionMissionValue[];
};

export type AboutTimelineItem = {
  year: string;
  title: string;
  body: string;
  tag: string;
};

export type AboutProgram = {
  title: string;
  body: string;
};

export type TestimonialItem = {
  id: string;
  quote: string;
  author: string;
  role: string;
  tag: string;
};

export type AboutContentData = {
  pillars: AboutPillar[];
  visionMission: AboutVisionMission;
  timeline: AboutTimelineItem[];
  programs: AboutProgram[];
  pathway: string[][];
  testimonials: TestimonialItem[];
  faqs: [string, string][];
};

export type WushuOriginItem = {
  era: string;
  title: string;
  body: string;
};

export type WushuDisciplineItem = {
  number: string;
  title: string;
  tag: string;
  image: Media;
  body: string;
};

export type WushuIndiaOdishaItem = {
  badge: string;
  title: string;
  body: string;
};

export type WushuContentData = {
  origins: WushuOriginItem[];
  disciplines: WushuDisciplineItem[];
  indiaOdisha: WushuIndiaOdishaItem[];
};

export type SiteImagesMap = {
  sanda: string;
  training: string;
  taolu: string;
  traditional: string;
  dojo: string;
  arena: string;
  judges: string;
  camp: string;
};

export type PageMediaItem = {
  banner: string;
  backdrop: string;
  subtitle: string;
};

export type HomeSectionCopy = {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel?: string;
};

export type HomePortalCopy = {
  eyebrow: string;
  title: string;
  text: string;
  ctaLabel: string;
};

export type HomeHeroCopy = {
  kicker: string;
  headlineLead: string;
  headlineEmphasis: string;
  intro: string;
  imageAlt: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
};

export type HomeStatsCopy = {
  registeredAthletesValue: string;
  registeredAthletesLabel: string;
  dojosLabel: string;
  medalsLabel: string;
  eventsLabel: string;
};

export type FooterCopy = {
  tagline: string;
  quickLinksTitle: string;
  exploreTitle: string;
  contactTitle: string;
};

export type TickerFallbackCopy = {
  locationText: string;
  associationText: string;
};

export type HomeContentData = {
  id: string;
  hero: HomeHeroCopy;
  stats: HomeStatsCopy;
  portals: {
    wushu: HomePortalCopy;
    about: HomePortalCopy;
  };
  sections: {
    members: HomeSectionCopy;
    news: HomeSectionCopy;
    events: HomeSectionCopy;
    gallery: HomeSectionCopy;
    dojos: HomeSectionCopy;
    achievements: HomeSectionCopy;
    recognitions: HomeSectionCopy;
    testimonials: HomeSectionCopy;
    faqs: HomeSectionCopy;
    contact: HomeSectionCopy;
  };
  footer: FooterCopy;
  tickerFallback: TickerFallbackCopy;
};

export type SectionHeadingCopy = {
  eyebrow: string;
  title: string;
  subtitle: string;
};

export type AboutPageContentData = {
  id: string;
  about: {
    banner: SectionHeadingCopy;
    visionMission: SectionHeadingCopy;
    timeline: SectionHeadingCopy;
    pillars: SectionHeadingCopy;
    pathway: SectionHeadingCopy;
    dojosCtaLabel: string;
    membersCtaLabel: string;
  };
  wushu: {
    banner: SectionHeadingCopy;
    origins: SectionHeadingCopy;
    disciplines: SectionHeadingCopy;
    indiaOdisha: SectionHeadingCopy;
    achievementsCtaLabel: string;
    dojosCtaLabel: string;
  };
};

export type SponsorData = {
  id: string;
  eyebrow: string;
  title: string;
  image: string;
  alt: string;
};

export type SiteContactData = {
  id: string;
  shortAddress: string;
  fullAddressPrefix: string;
  fullAddressSuffix: string;
  email: string;
  phoneDisplay: string;
  phoneHref: string;
  officeHours: string;
  socialPlatforms: string[];
  mapExternalUrl: string;
  mapEmbedUrl: string;
  officeSection: SectionHeadingCopy;
  formSection: SectionHeadingCopy;
  mapSection: {
    eyebrow: string;
    title: string;
    linkLabel: string;
    iframeTitle: string;
  };
};

export type EnquiryTopic = {
  id: string;
  label: string;
  isDojoFeature?: boolean;
};
