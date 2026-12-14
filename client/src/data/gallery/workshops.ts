import type { GalleryAlbum } from "../../types";
import { judges, taolu } from "../media";

export const workshopsGallery: GalleryAlbum[] = [
  {
    id: "referee-workshop-1",
    title: "Referee & Judges Clinic",
    category: "Workshops",
    type: "photos",
    eventId: "referee-workshop",
    date: "2027-02-02",
    image: judges,
    media: [
      { id: "referee-workshop-1-photo-1", ...judges },
      { id: "referee-workshop-1-photo-2", ...taolu },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
  {
    id: "referee-workshop-2",
    title: "Taolu Technical Review",
    category: "Workshops",
    type: "photos",
    eventId: "referee-workshop",
    date: "2027-02-02",
    image: taolu,
    media: [
      { id: "referee-workshop-2-photo-1", ...judges },
      { id: "referee-workshop-2-photo-2", ...taolu },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
