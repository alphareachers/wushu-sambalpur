import { useSearchParams } from "react-router-dom";
import { nextFilterSearchParams } from "../../../shared/utils/routing";
import type { MedalTier } from "../../../types";
import { AchievementTiers } from "../components/achievements/AchievementTiers";
import { ChampionshipSpotlight } from "../components/achievements/ChampionshipSpotlight";
import { MedalWinners } from "../components/achievements/MedalWinners";

const VALID_TIERS = new Set<MedalTier>(["International", "National", "State"]);

export function AchievementsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTier = searchParams.get("tier") as MedalTier | null;
  const selectedTier = rawTier && VALID_TIERS.has(rawTier) ? rawTier : null;

  function handleSelectTier(tier: MedalTier | null) {
    setSearchParams(nextFilterSearchParams(searchParams, { tier }));
  }

  return (
    <>
      <ChampionshipSpotlight />
      <AchievementTiers
        selectedTier={selectedTier}
        onSelectTier={handleSelectTier}
        interactive
        showHeading={false}
      />
      <MedalWinners selectedTier={selectedTier} onClearTier={() => handleSelectTier(null)} />
    </>
  );
}
