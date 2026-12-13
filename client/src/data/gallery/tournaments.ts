import { tournamentsEvents } from "../events/tournaments";
import { arena, sparring } from "../media";
import type { GalleryAlbum, Media } from "../../types";

const tournamentsMediaSet: Media[] = [arena, sparring];
const tournamentsAlbumTitles = [["State Championship Arena", "Sanda & Podium Moments"]];

export const tournamentsGallery: GalleryAlbum[] = tournamentsEvents.flatMap((event, i) =>
  tournamentsAlbumTitles[i].map((title, j) => ({
    id: `${event.id}-${j + 1}`,
    title,
    category: event.category,
    type: "photos",
    eventId: event.id,
    date: event.date,
    image: j ? tournamentsMediaSet[1] : (event.image ?? tournamentsMediaSet[0]),
    media: tournamentsMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  })),
);
