import type { Entry } from "../data/types";
import { env } from "./env";

export const activityTypes = ["Camps", "Workshops", "Tournaments", "Other Activities"];

/** Configurable upper navbar news ticker settings (auto-runs from latest news by default). */
export const tickerSettings = {
  enabled: true,
  label: "Updates",
  extraItems: [] as string[],
};

/** Configurable homepage preview item counts (adjustable without editing page JSX). */
export const homeDisplaySettings = {
  newsCount: 3,
  eventsCount: 3,
  galleryCount: 3,
  registeredAthletesStat: "450+",
};

/** Configurable office contact details, social handles, and map endpoints. */
export const contactSettings = {
  organizationName: env.appName,
  shortAddress: "Near Kacheri Road, Sambalpur – 768001, Odisha",
  fullAddressPrefix: "Sambalpur Wushu District Association, ",
  fullAddressSuffix: ", India",
  email: "sambalpurwushu@gmail.com",
  phoneDisplay: "+91 98765 43210",
  phoneHref: "+919876543210",
  officeHours: "Monday – Saturday, 10:00 AM – 6:00 PM",
  socialPlatforms: ["Instagram", "Facebook", "YouTube", "WhatsApp"] as const,
  mapExternalUrl: "https://maps.google.com/?q=Kacheri+Road,+Sambalpur,+Odisha",
  mapEmbedUrl:
    "https://maps.google.com/maps?q=Kacheri%20Road%2C%20Sambalpur%2C%20Odisha&t=&z=14&ie=UTF8&iwloc=&output=embed",
};

export const enquiryTopics = [
  "General Enquiry",
  "Athlete / Dojo Admission",
  "Conditioning Camps & Trials",
  "Get your dojo featured",
  "Coaching & Referee Workshop",
  "Sponsorship & Institutional Partnership",
] as const;

export const enquiryLimits = {
  cooldownMs: 8000,
  maxNameLength: 100,
  maxContactLength: 120,
  maxDojoLength: 140,
  maxMessageLength: 1500,
  minMessageLength: 10,
};

export const categories: Record<string, string[]> = {
  events: activityTypes,
  achievements: [],
  gallery: activityTypes,
  dojos: ["Hans Nagar", "Burla", "Hirakud", "Khetrajpur"],
};

export const emptyMessages: Record<string, string> = {
  events: "No camps or events available yet.",
  news: "No news published yet.",
  gallery: "No gallery albums available.",
  dojos: "No dojos listed yet.",
  achievements: "No achievements added yet.",
  members: "No members listed yet.",
  leadership: "No leadership profiles listed yet.",
  recognitions: "No recognitions published yet.",
  affiliations: "No affiliations published yet.",
  documents: "No documents published yet.",
};

export const fields: Record<string, [string, keyof Entry][]> = {
  events: [
    ["Camp / Event name", "title"],
    ["Category", "category"],
    ["Date", "date"],
    ["Venue", "venue"],
    ["Status", "status"],
  ],
  news: [
    ["Headline", "title"],
    ["Publication date", "date"],
    ["Summary", "summary"],
  ],
  gallery: [
    ["Album title", "title"],
    ["Related camp / event", "eventId"],
    ["Date", "date"],
    ["Photographs", "media"],
  ],
  dojos: [
    ["Instructor", "instructor"],
    ["Contact", "contact"],
    ["Schedule & Disciplines", "training"],
  ],
  achievements: [
    ["Achievement title", "title"],
    ["Category", "category"],
    ["Athlete name", "athlete"],
    ["Competition", "competition"],
    ["Year", "year"],
    ["Medal or position", "position"],
  ],
  members: [
    ["Name", "title"],
    ["Designation", "designation"],
  ],
  recognitions: [
    ["Organisation", "title"],
    ["Recognition / Affiliation Details", "summary"],
  ],
  affiliations: [
    ["Organisation", "title"],
    ["Affiliation details", "summary"],
  ],
  documents: [
    ["Document title", "title"],
    ["Publication date", "date"],
  ],
};

export const fieldsFor = (group: string) =>
  fields[group === "leadership" ? "members" : group] ?? [];
