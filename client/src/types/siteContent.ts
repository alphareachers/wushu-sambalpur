import type { Media } from "./records";

export type AboutPillar = {
  id: string;
  number: string;
  title: string;
  body: string;
};

export type VisionMissionValue = {
  id: string;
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
  id: string;
  year: string;
  title: string;
  body: string;
  tag: string;
};

export type AboutProgram = {
  id: string;
  title: string;
  body: string;
};

export type AboutPathwayStep = {
  id: string;
  step: string;
  title: string;
  detail: string;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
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
  pathway: AboutPathwayStep[];
  testimonials: TestimonialItem[];
  faqs: Faq[];
};

export type WushuDetailFact = {
  label: string;
  value: string;
};

export type WushuOriginItem = {
  id: string;
  era: string;
  yearBadge: string;
  chapterLabel: string;
  location: string;
  title: string;
  milestoneNote: string;
  body: string;
  extendedDescription: string;
  highlights: string[];
  facts: WushuDetailFact[];
};

export type WushuDisciplineItem = {
  id: string;
  number: string;
  title: string;
  tag: string;
  image: Media;
  body: string;
  extendedDescription: string;
  highlights: string[];
  facts: WushuDetailFact[];
};

export type WushuIndiaOdishaItem = {
  id: string;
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
  lightHero: string;
  lightSandaHero: string;
  lightWave: string;
  lightEnso: string;
};

export type PageMediaItem = {
  banner: string;
  lightBanner?: string;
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
    medalWinners: HomeSectionCopy;
    recognitions: HomeSectionCopy;
    testimonials: HomeSectionCopy;
    faqs: HomeSectionCopy;
    contact: HomeSectionCopy;
  };
  notFound: HomeSectionCopy;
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
    coreValues: SectionHeadingCopy;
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
  faqs: {
    cta: SectionHeadingCopy & { ctaLabel: string };
  };
};

export type SponsorData = {
  id: string;
  eyebrow: string;
  title: string;
  image: string;
  alt: string;
  hideLabel: string;
  showLabel: string;
  hiddenNotice: string;
};

export type SiteContactData = {
  id: string;
  brandName: string;
  brandSubtitle: string;
  brandLogoAlt: string;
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

export type PrivacyPolicySection = {
  id: string;
  badge: string;
  title: string;
  points: string[];
};

export type PrivacyPolicyData = {
  id: string;
  eyebrow: string;
  title: string;
  lastUpdated: string;
  intro: string;
  sections: PrivacyPolicySection[];
  grievanceHeading: string;
  grievanceBody: string;
};
