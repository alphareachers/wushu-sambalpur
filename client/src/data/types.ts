export type Media = { src: string; alt: string; kind: "photo" | "video"; captions?: string };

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
