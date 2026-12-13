import type { GalleryAlbum, Media } from "../../types";
import { camp, training } from "../media";

const campsMediaSet: Media[] = [camp, training];

export const campsGallery: GalleryAlbum[] = [
  {
    id: "winter-camp-1",
    title: "Winter Conditioning Camp",
    category: "Camps",
    type: "photos",
    eventId: "winter-camp",
    date: "2027-01-12",
    image: camp,
    media: campsMediaSet,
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
    media: campsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  },
];
