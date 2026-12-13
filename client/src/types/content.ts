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
