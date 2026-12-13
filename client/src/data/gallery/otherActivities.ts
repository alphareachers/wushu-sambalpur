import { otherActivitiesEvents } from "../events/otherActivities";
import { dojo, traditional } from "../media";
import type { GalleryAlbum, Media } from "../../types";

const otherActivitiesMediaSet: Media[] = [traditional, dojo];
const otherActivitiesAlbumTitles = [["Traditional Weapon Demo", "Dojo Heritage & Practice"]];

export const otherActivitiesGallery: GalleryAlbum[] = otherActivitiesEvents.flatMap((event, i) =>
  otherActivitiesAlbumTitles[i].map((title, j) => ({
    id: `${event.id}-${j + 1}`,
    title,
    category: event.category,
    type: "photos",
    eventId: event.id,
    date: event.date,
    image: j ? otherActivitiesMediaSet[1] : (event.image ?? otherActivitiesMediaSet[0]),
    media: otherActivitiesMediaSet,
    summary: "Photo highlights from Sambalpur Wushu camps, seminars, and tournaments.",
  })),
);
