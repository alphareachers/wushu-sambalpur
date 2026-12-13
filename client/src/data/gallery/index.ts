import { campsGallery } from "./camps";
import { otherActivitiesGallery } from "./otherActivities";
import { tournamentsGallery } from "./tournaments";
import { workshopsGallery } from "./workshops";
import type { Entry } from "../../types";

export const gallery: Entry[] = [
  ...campsGallery,
  ...workshopsGallery,
  ...tournamentsGallery,
  ...otherActivitiesGallery,
];
