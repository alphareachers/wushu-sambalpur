import { getAchievementTiers } from "../../../../services/achievementsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { gridCount } from "../../../../shared/utils/routing";
import type { MedalTier } from "../../../../types";

export function AchievementTiers({
  selectedTier,
  onSelectTier,
  interactive = false,
  showHeading = true,
}: {
  selectedTier?: MedalTier | null;
  onSelectTier?: (tier: MedalTier | null) => void;
  interactive?: boolean;
  showHeading?: boolean;
}) {
  const { data: tiers, loading, error, retry } = useAsyncData(getAchievementTiers);
  if (loading || error || !tiers) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const visibleTiers = tiers.filter((item) => item.gold + item.silver + item.bronze > 0);
  if (!visibleTiers.length) return null;

  const tierSummary = visibleTiers
    .map((item) => item.tier)
    .join(", ")
    .replace(/, ([^,]*)$/, " & $1");

  return (
    <section className="achievement-intro">
      {showHeading ? (
        <div className="center-heading">
          <p className="section-label">Medal Tally</p>
          <h2>Achievements</h2>
          <p>Precision in motion, victory in the making. {tierSummary} podium counts.</p>
        </div>
      ) : (
        <div className="center-heading">
          <p className="section-label">Medal Tally</p>
        </div>
      )}

      <div className="tier-grid" data-count={gridCount(visibleTiers.length)}>
        {visibleTiers.map((item) => {
          const isSelected = selectedTier === item.tier;
          const Tag = interactive ? "button" : "article";
          return (
            <Tag
              key={item.tier}
              {...(interactive
                ? {
                    type: "button" as const,
                    onClick: () => onSelectTier?.(isSelected ? null : item.tier),
                    "aria-pressed": isSelected,
                  }
                : {})}
              className={`tier-card tier-${item.theme} ${isSelected ? "tier-selected" : ""}`}
            >
              <div className="tier-head">
                <img className="tier-thumb" src={item.image} alt={item.imageAlt} />
                <div>
                  <h3>{item.tier}</h3>
                  <p>{item.subtitle}</p>
                </div>
                {interactive && (
                  <span className="tier-chevron" aria-hidden="true">
                    {isSelected ? "▲" : "▼"}
                  </span>
                )}
              </div>
              <dl className="tier-counts">
                <div>
                  <dt>
                    <span className="medal-circle gold" aria-hidden="true" />
                    Gold
                  </dt>
                  <dd>{item.gold}</dd>
                </div>
                <div>
                  <dt>
                    <span className="medal-circle silver" aria-hidden="true" />
                    Silver
                  </dt>
                  <dd>{item.silver}</dd>
                </div>
                <div>
                  <dt>
                    <span className="medal-circle bronze" aria-hidden="true" />
                    Bronze
                  </dt>
                  <dd>{item.bronze}</dd>
                </div>
              </dl>
            </Tag>
          );
        })}
      </div>
    </section>
  );
}
