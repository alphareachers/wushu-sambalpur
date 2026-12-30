import { achievementHighlightTemplate, tierDefinitions } from "../data/achievementConfig";
import { sparring, taolu } from "../data/media";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type {
  AchievementHighlight,
  AchievementItem,
  AchievementTierSummary,
  MedalWinner,
} from "../types";
import { getImageUrl, resolveMedia, resolveRecordMedia } from "./mediaService";
import { getNews } from "./newsService";

export async function getMedalWinners(): Promise<MedalWinner[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const newsItems = await getNews();
  return newsItems.flatMap((article) =>
    (article.medals ?? []).map((record, index) => ({
      id: `${article.id}-medal-${index + 1}`,
      athlete: record.athlete,
      medal: record.medal,
      tier: record.tier,
      event: record.event || article.title,
      trainingCentre: record.trainingCentre || "Sambalpur District Unit",
      coach: record.coach || "Association Coaching Panel",
      year: record.year || article.date.slice(0, 4) || "2026",
    })),
  );
}

export async function getAchievements(): Promise<AchievementItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const winners = await getMedalWinners();
  return winners
    .map((winner) => ({
      id: winner.id,
      title: `${winner.athlete} — ${winner.tier} ${winner.medal} Medalist`,
      category: winner.tier,
      athlete: winner.athlete,
      competition: winner.event,
      year: winner.year,
      position: `${winner.medal} Medal`,
      image: winner.tier === "State" ? sparring : taolu,
    }))
    .map(resolveRecordMedia);
}

export async function getAchievementById(id?: string): Promise<AchievementItem | undefined> {
  if (!id) return undefined;
  const items = await getAchievements();
  return items.find((item) => item.id === id);
}

export async function getAchievementTiers(): Promise<AchievementTierSummary[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  const winners = await getMedalWinners();
  return tierDefinitions.map((tierDef) => {
    const tierWinners = winners.filter((w) => w.tier === tierDef.tier);
    return {
      ...tierDef,
      image: getImageUrl(tierDef.image),
      gold: tierWinners.filter((w) => w.medal === "Gold").length,
      silver: tierWinners.filter((w) => w.medal === "Silver").length,
      bronze: tierWinners.filter((w) => w.medal === "Bronze").length,
    };
  });
}

export async function getAchievementHighlight(): Promise<AchievementHighlight> {
  const winners = await getMedalWinners();
  const gold = winners.filter((w) => w.medal === "Gold").length;
  const silver = winners.filter((w) => w.medal === "Silver").length;
  const bronze = winners.filter((w) => w.medal === "Bronze").length;
  const tiers = await getAchievementTiers();
  const activeTierNames = tiers
    .filter((t) => t.gold + t.silver + t.bronze > 0)
    .map((t) => t.tier)
    .join(" & ");

  return {
    ...achievementHighlightTemplate,
    medalSummary: `${winners.length} Official Podium Finishes`,
    subSummary: `${gold} Gold · ${silver} Silver · ${bronze} Bronze Across ${activeTierNames || "All"} Mats`,
    image: resolveMedia(achievementHighlightTemplate.image),
  };
}
