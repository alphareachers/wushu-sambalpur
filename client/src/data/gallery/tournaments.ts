import type { GalleryAlbum } from "../../types";
import { arena, sparring } from "../media";

export const tournamentsGallery: GalleryAlbum[] = [
  {
    id: "district-championship-1",
    title: "State Championship Arena",
    category: "Tournaments",
    type: "photos",
    eventId: "district-championship",
    date: "2027-02-18",
    image: arena,
    media: [
      { id: "district-championship-1-photo-1", ...arena },
      { id: "district-championship-1-photo-2", ...sparring },
    ],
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
    media: [
      { id: "district-championship-2-photo-1", ...arena },
      { id: "district-championship-2-photo-2", ...sparring },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
