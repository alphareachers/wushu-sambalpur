import type { GalleryAlbum, Media } from "../../types";
import { arena, sparring } from "../media";

const tournamentsMediaSet: Media[] = [arena, sparring];

export const tournamentsGallery: GalleryAlbum[] = [
  {
    id: "district-championship-1",
    title: "State Championship Arena",
    category: "Tournaments",
    type: "photos",
    eventId: "district-championship",
    date: "2027-02-18",
    image: arena,
    media: tournamentsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
  {
    id: "district-championship-2",
    title: "Sanda & Podium Moments",
    category: "Tournaments",
    type: "photos",
    eventId: "district-championship",
    date: "2027-02-18",
    image: sparring,
    media: tournamentsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
