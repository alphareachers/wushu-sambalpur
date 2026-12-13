import { campsGallery } from "./camps";
import { otherActivitiesGallery } from "./otherActivities";
import { tournamentsGallery } from "./tournaments";
import { workshopsGallery } from "./workshops";
import type { GalleryAlbum } from "../../types";

export const gallery: GalleryAlbum[] = [
  ...campsGallery,
  ...workshopsGallery,
  ...tournamentsGallery,
  ...otherActivitiesGallery,
];
