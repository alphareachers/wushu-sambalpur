import type { GalleryAlbum, Media } from "../../types";
import { judges, taolu } from "../media";

const workshopsMediaSet: Media[] = [judges, taolu];

export const workshopsGallery: GalleryAlbum[] = [
  {
    id: "referee-workshop-1",
    title: "Referee & Judges Clinic",
    category: "Workshops",
    type: "photos",
    eventId: "referee-workshop",
    date: "2027-02-02",
    image: judges,
    media: workshopsMediaSet,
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
    media: workshopsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
