import { achievementHighlight, achievements, achievementTierData, medalWinners } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type {
  AchievementHighlight,
  AchievementItem,
  AchievementTierSummary,
  MedalWinner,
} from "../types";
import { getImageUrl, resolveMedia, resolveRecordMedia } from "./mediaService";

export async function getAchievements(): Promise<AchievementItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return achievements.map(resolveRecordMedia);
}

export async function getAchievementById(id?: string): Promise<AchievementItem | undefined> {
  if (!id) return undefined;
  const items = await getAchievements();
  return items.find((item) => item.id === id);
}

export async function getMedalWinners(): Promise<MedalWinner[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return medalWinners;
}

export async function getAchievementTiers(): Promise<AchievementTierSummary[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return achievementTierData.map((tier) => ({
    ...tier,
    image: getImageUrl(tier.image),
  }));
}

export async function getAchievementHighlight(): Promise<AchievementHighlight> {
  return {
    ...achievementHighlight,
    image: resolveMedia(achievementHighlight.image),
  };
}
