import type { GalleryAlbum, Media } from "../../types";
import { dojo, traditional } from "../media";

const otherActivitiesMediaSet: Media[] = [traditional, dojo];

export const otherActivitiesGallery: GalleryAlbum[] = [
  {
    id: "sports-day-1",
    title: "Traditional Weapon Demo",
    category: "Other Activities",
    type: "photos",
    eventId: "sports-day",
    date: "2026-08-29",
    image: traditional,
    media: otherActivitiesMediaSet,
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
    media: otherActivitiesMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
