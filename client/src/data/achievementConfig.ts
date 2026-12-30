import type { MedalTier } from "../types";
import { arena } from "./media";

export const tierDefinitions: {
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
    image: "tiers/tier-intl.webp",
    imageAlt: "Glowing global network globe representing International Wushu",
  },
  {
    id: "tier-nat",
    tier: "National",
    subtitle: "WAI Nationals & Khelo India",
    theme: "nat",
    image: "tiers/tier-nat.webp",
    imageAlt: "Waving Indian tricolour flag representing National Wushu",
  },
  {
    id: "tier-state",
    tier: "State",
    subtitle: "Odisha State Championships",
    theme: "state",
    image: "tiers/tier-state.webp",
    imageAlt: "Historic Odisha temple representing State Wushu Championships",
  },
];

export const achievementHighlightTemplate = {
  eyebrow: "Championship Spotlight",
  headline: "Sambalpur Squad Podium Run",
  event: "National & Odisha State Championship Cycle",
  date: "2024 – 2026 Competitive Season",
  venue: "Coimbatore · Bagalkot · Cuttack",
  organisedBy: "Wushu Association of India (WAI) & Wushu Association of Odisha (WAO)",
  image: arena,
};
