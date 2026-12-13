import { achievementHighlight, achievements, achievementTierData, medalWinners } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { AchievementHighlight, AchievementTierSummary, Entry, MedalWinner } from "../types";

export async function getAchievements(): Promise<Entry[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return achievements;
}

export async function getAchievementById(id?: string): Promise<Entry | undefined> {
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
  return achievementTierData;
}

export async function getAchievementHighlight(): Promise<AchievementHighlight> {
  return achievementHighlight;
}
