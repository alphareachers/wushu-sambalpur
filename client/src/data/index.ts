import { achievements } from "./achievements";
import { dojos } from "./dojos/dojos";
import { events } from "./events";
import { gallery } from "./gallery";
import { members } from "./members";
import { news } from "./news";
import { recognitions } from "./recognitions";
import type { ContentArea, ContentRecord } from "../types";

export * from "./about";
export { aboutPageContent } from "./aboutContent";
export {
  applyAdminMetadata,
  getAdminFieldLimits,
  getAdminImagePresets,
  getAdminSectionSchemas,
  getAdminValidationMeta,
  getLoadedAdminMetadata,
  resetAdminMetadataForTests,
} from "./adminSchemas";
export { authContent } from "./authContent";
export {
  achievementHighlight,
  achievements,
  achievementTierData,
  medalWinners,
} from "./achievements";
export { dojos } from "./dojos/dojos";
export { enquiryTopics } from "./enquiryTopics";
export { events } from "./events";
export { gallery } from "./gallery";
export { homeContent } from "./homeContent";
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
export { pageBanners } from "./pageBanners";
export { privacyContent } from "./privacyContent";
export { recognitions } from "./recognitions";
export { siteContact } from "./siteContact";
export { sponsorsData } from "./sponsors";
export * from "./wushu";

export const listings: Record<ContentArea, ContentRecord[]> = {
  news,
  events,
  gallery,
  achievements,
  dojos,
  members,
  recognitions,
};
