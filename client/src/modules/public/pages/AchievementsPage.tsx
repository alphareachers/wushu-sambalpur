import type { MedalTier } from "../../../types";
import { AchievementTiers } from "../components/achievements/AchievementTiers";
import { ChampionshipSpotlight } from "../components/achievements/ChampionshipSpotlight";
import { MedalWinners } from "../components/achievements/MedalWinners";

export function AchievementsPage({
  selectedTier,
  onSelectTier,
}: {
  selectedTier: MedalTier | null;
  onSelectTier: (tier: MedalTier | null) => void;
}) {
  return (
    <>
      <ChampionshipSpotlight />
      <AchievementTiers
        selectedTier={selectedTier}
        onSelectTier={onSelectTier}
        interactive
        showHeading={false}
      />
      <MedalWinners selectedTier={selectedTier} onClearTier={() => onSelectTier(null)} />
    </>
  );
}
