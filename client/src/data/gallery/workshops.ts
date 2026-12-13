import { workshopsEvents } from "../events/workshops";
import { judges, taolu } from "../media";
import type { GalleryAlbum, Media } from "../../types";

const workshopsMediaSet: Media[] = [judges, taolu];
const workshopsAlbumTitles = [["Referee & Judges Clinic", "Taolu Technical Review"]];

export const workshopsGallery: GalleryAlbum[] = workshopsEvents.flatMap((event, i) =>
  workshopsAlbumTitles[i].map((title, j) => ({
    id: `${event.id}-${j + 1}`,
    title,
    category: event.category,
    type: "photos",
    eventId: event.id,
    date: event.date,
    image: j ? workshopsMediaSet[1] : (event.image ?? workshopsMediaSet[0]),
    media: workshopsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  })),
);
