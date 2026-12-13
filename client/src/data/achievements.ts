import { arena, sparring, taolu } from "./media";
import { news } from "./news";
import type { AchievementItem, MedalTier, MedalWinner } from "../types";

const base = import.meta.env.BASE_URL;

/** Medals are derived automatically whenever news dispatches include medal results. */
export const medalWinners: MedalWinner[] = news.flatMap((article) =>
  (article.medals ?? []).map((record, index) => ({
    id: `${article.id}-medal-${index + 1}`,
    athlete: record.athlete,
    medal: record.medal,
    tier: record.tier,
    event: record.event || article.title,
    trainingCentre: record.trainingCentre || "Sambalpur District Unit",
    coach: record.coach || "Association Coaching Panel",
    year: record.year || article.date?.match(/\b(20\d{2})\b/)?.[1] || "2026",
  })),
);

export const achievements: AchievementItem[] = medalWinners.map((winner) => ({
  id: winner.id,
  title: `${winner.athlete} — ${winner.tier} ${winner.medal} Medalist`,
  category: winner.tier,
  athlete: winner.athlete,
  competition: winner.event,
  year: winner.year,
  position: `${winner.medal} Medal`,
  image: winner.tier === "State" ? sparring : taolu,
}));

const tierDefinitions: {
  id: string;
  tier: MedalTier;
  subtitle: string;
  theme: "intl" | "nat" | "state";
  image: string;
  imageAlt: string;
}[] = [
  {
    id: "tier-intl",
    tier: "International",
    subtitle: "IWUF & Continental Arena",
    theme: "intl",
    image: `${base}tier-intl.jpg`,
    imageAlt: "Glowing global network globe representing International Wushu",
  },
  {
    id: "tier-nat",
    tier: "National",
    subtitle: "WAI Nationals & Khelo India",
    theme: "nat",
    image: `${base}tier-nat.jpg`,
    imageAlt: "Waving Indian tricolour flag representing National Wushu",
  },
  {
    id: "tier-state",
    tier: "State",
    subtitle: "Odisha State Championships",
    theme: "state",
    image: `${base}tier-state.jpg`,
    imageAlt: "Historic Odisha temple representing State Wushu Championships",
  },
];

/** Medal tally per tier calculated automatically from News dispatches. */
export const achievementTierData = tierDefinitions.map((def) => {
  const tierWinners = medalWinners.filter((w) => w.tier === def.tier);
  return {
    ...def,
    gold: tierWinners.filter((w) => w.medal === "Gold").length,
    silver: tierWinners.filter((w) => w.medal === "Silver").length,
    bronze: tierWinners.filter((w) => w.medal === "Bronze").length,
  };
});

const totalGold = medalWinners.filter((w) => w.medal === "Gold").length;
const totalSilver = medalWinners.filter((w) => w.medal === "Silver").length;
const totalBronze = medalWinners.filter((w) => w.medal === "Bronze").length;
const activeTierNames = achievementTierData
  .filter((t) => t.gold + t.silver + t.bronze > 0)
  .map((t) => t.tier)
  .join(" & ");

export const achievementHighlight = {
  eyebrow: "Championship Spotlight",
  headline: "Sambalpur Squad Podium Run",
  medalSummary: `${medalWinners.length} Official Podium Finishes`,
  subSummary: `${totalGold} Gold · ${totalSilver} Silver · ${totalBronze} Bronze Across ${activeTierNames || "All"} Mats`,
  event: "National & Odisha State Championship Cycle",
  date: "2024 – 2026 Competitive Season",
  venue: "Coimbatore · Bagalkot · Cuttack",
  organisedBy: "Wushu Association of India (WAI) & Wushu Association of Odisha (WAO)",
  image: arena,
};
