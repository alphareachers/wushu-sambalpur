import { campsEvents } from "../events/camps";
import { camp, training } from "../media";
import type { GalleryAlbum, Media } from "../../types";

const campsMediaSet: Media[] = [camp, training];
const campsAlbumTitles = [["Winter Conditioning Camp", "Group Drill & Stance Camp"]];

export const campsGallery: GalleryAlbum[] = campsEvents.flatMap((event, i) =>
  campsAlbumTitles[i].map((title, j) => ({
    id: `${event.id}-${j + 1}`,
    title,
    category: event.category,
    type: "photos",
    eventId: event.id,
    date: event.date,
    image: j ? campsMediaSet[1] : (event.image ?? campsMediaSet[0]),
    media: campsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  })),
);
