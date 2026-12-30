export type Media = {
  src: string;
  alt: string;
  kind: "photo" | "video";
  captions?: string;
};

export type GalleryMediaItem = Media & {
  id: string;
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

export type ContentArea =
  | "news"
  | "events"
  | "gallery"
  | "achievements"
  | "dojos"
  | "members"
  | "recognitions";

export type NoticeDisplayMode = "auto" | "show" | "hide";

export type NewsItem = {
  id: string;
  title: string;
  date: string;
  summary: string;
  body: string;
  noticeDisplay?: NoticeDisplayMode;
  image?: Media;
  video?: Media;
  eventId?: string;
  albumId?: string;
  medals?: MedalRecord[];
};

export type SubEventItem = {
  id: string;
  title: string;
  startDate?: string;
  endDate?: string;
  venue?: string;
  summary?: string;
  body?: string;
  image?: Media;
};

export type EventItem = {
  id: string;
  title: string;
  category: string;
  status?: "upcoming" | "past";
  registration?: boolean;
  startDate: string;
  endDate?: string;
  venue: string;
  location?: string;
  summary: string;
  body: string;
  noticeDisplay?: NoticeDisplayMode;
  image?: Media;
  video?: Media;
  subEvents?: SubEventItem[];
};

export type GalleryAlbum = {
  id: string;
  title: string;
  category: string;
  type: "photos" | "videos";
  eventId?: string;
  date: string;
  image: Media;
  media: GalleryMediaItem[];
  summary: string;
};

export type Dojo = {
  id: string;
  title: string;
  locality: string;
  location: string;
  instructor: string;
  contact: string;
  training: string;
  image: Media;
  summary?: string;
  body?: string;
};

export type Member = {
  id: string;
  title: string;
  designation: string;
  reportsTo?: string;
  bio: string;
  image?: Media;
};

export type Recognition = {
  id: string;
  title: string;
  summary: string;
  body: string;
  documentUrl?: string;
  image?: Media;
};

export type AchievementItem = {
  id: string;
  title: string;
  category: MedalTier;
  athlete: string;
  competition: string;
  year: string;
  position: string;
  image?: Media;
};

export type ContentRecord =
  | NewsItem
  | EventItem
  | SubEventItem
  | GalleryAlbum
  | Dojo
  | Member
  | Recognition
  | AchievementItem;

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
  id: string;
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
