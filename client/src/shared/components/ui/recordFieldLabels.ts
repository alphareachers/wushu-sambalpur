import type { ContentArea } from "../../../types";

export const fields: Record<ContentArea, [string, string][]> = {
  events: [
    ["Camp / Event name", "title"],
    ["Category", "category"],
    ["Date", "startDate"],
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
    ["Videos", "videos"],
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
};

export const fieldsFor = (group: ContentArea) => fields[group] ?? [];
