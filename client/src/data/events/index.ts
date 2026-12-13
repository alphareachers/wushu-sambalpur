import { campsEvents } from "./camps";
import { otherActivitiesEvents } from "./otherActivities";
import { tournamentsEvents } from "./tournaments";
import { workshopsEvents } from "./workshops";
import type { EventItem } from "../../types";

export const events: EventItem[] = [
  ...campsEvents,
  ...workshopsEvents,
  ...tournamentsEvents,
  ...otherActivitiesEvents,
];
