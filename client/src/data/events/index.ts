import { campsEvents } from "./camps";
import { otherActivitiesEvents } from "./otherActivities";
import { tournamentsEvents } from "./tournaments";
import { workshopsEvents } from "./workshops";
import type { Entry } from "../../types";

export const events: Entry[] = [
  ...campsEvents,
  ...workshopsEvents,
  ...tournamentsEvents,
  ...otherActivitiesEvents,
];
