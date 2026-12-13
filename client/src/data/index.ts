import { achievements } from "./achievements";
import { dojos } from "./dojos/dojos";
import { events } from "./events";
import { gallery } from "./gallery";
import { members } from "./members";
import { news } from "./news";
import { recognitions } from "./recognitions";
import type { Entry } from "./types";

export * from "./about";
export {
  achievementHighlight,
  achievements,
  achievementTierData,
  medalWinners,
} from "./achievements";
export { dojos } from "./dojos/dojos";
export { events } from "./events";
export { gallery } from "./gallery";
export {
  arena,
  camp,
  dojo,
  judges,
  siteImages,
  sparring,
  taolu,
  traditional,
  training,
} from "./media";
export { members } from "./members";
export { news } from "./news";
export { recognitions } from "./recognitions";
export type { Entry, MedalRecord, MedalTier, MedalWinner, Media } from "./types";
export * from "./wushu";

export const listings: Record<string, Entry[]> = {
  news,
  events,
  gallery,
  achievements,
  dojos,
  members,
  recognitions,
};
