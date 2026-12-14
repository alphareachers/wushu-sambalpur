import type { GalleryAlbum } from "../../types";
import { dojo, traditional } from "../media";

export const otherActivitiesGallery: GalleryAlbum[] = [
  {
    id: "sports-day-1",
    title: "Traditional Weapon Demo",
    category: "Other Activities",
    type: "photos",
    eventId: "sports-day",
    date: "2026-08-29",
    image: traditional,
    media: [
      { id: "sports-day-1-photo-1", ...traditional },
      { id: "sports-day-1-photo-2", ...dojo },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
  {
    id: "sports-day-2",
    title: "Dojo Heritage & Practice",
    category: "Other Activities",
    type: "photos",
    eventId: "sports-day",
    date: "2026-08-29",
    image: dojo,
    media: [
      { id: "sports-day-2-photo-1", ...traditional },
      { id: "sports-day-2-photo-2", ...dojo },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
