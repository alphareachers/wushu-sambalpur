import type { ContentArea } from "../../../types";

export const fields: Record<ContentArea | "affiliations" | "documents", [string, string][]> = {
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
  fields[(group === "leadership" ? "members" : group) as keyof typeof fields] ?? [];
