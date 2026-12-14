import type { GalleryAlbum } from "../../types";
import { camp, training } from "../media";

export const campsGallery: GalleryAlbum[] = [
  {
    id: "winter-camp-1",
    title: "Winter Conditioning Camp",
    category: "Camps",
    type: "photos",
    eventId: "winter-camp",
    date: "2027-01-12",
    image: camp,
    media: [
      { id: "winter-camp-1-photo-1", ...camp },
      { id: "winter-camp-1-photo-2", ...training },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
  {
    id: "winter-camp-2",
    title: "Group Drill & Stance Camp",
    category: "Camps",
    type: "photos",
    eventId: "winter-camp",
    date: "2027-01-12",
    image: training,
    media: [
      { id: "winter-camp-2-photo-1", ...camp },
      { id: "winter-camp-2-photo-2", ...training },
    ],
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
