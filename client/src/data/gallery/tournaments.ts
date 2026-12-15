import type { GalleryAlbum } from "../../types";
import { arena, sparring, taolu } from "../media";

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
  {
    id: "district-championship-video-1",
    title: "Championship Highlights Clip",
    category: "Tournaments",
    type: "videos",
    eventId: "district-championship",
    date: "2027-02-18",
    image: taolu,
    media: [
      {
        id: "district-championship-video-1-clip-1",
        src: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
        alt: "Sample highlight video clip featured in the Video Gallery",
        kind: "video",
      },
    ],
    summary: "Sample video clip featured in the Video Gallery section.",
  },
];
