import { getMedalWinners } from "../../../../services/achievementsService";
import { getHomeContent } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { Empty } from "../../../../shared/components/ui/MediaHelpers";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import type { MedalTier } from "../../../../types";
import { MedalBadge } from "./MedalBadge";

export function MedalWinners({
  selectedTier,
  onClearTier,
}: {
  selectedTier?: MedalTier | null;
  onClearTier?: () => void;
}) {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [medalWinners, homeData] = await Promise.all([getMedalWinners(), getHomeContent()]);
    return { medalWinners, heading: homeData.sections.medalWinners };
  });
  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const { medalWinners, heading } = data;
  const rows = selectedTier ? medalWinners.filter((w) => w.tier === selectedTier) : medalWinners;
  return (
    <section className="medal-winners-section" aria-labelledby="medal-winners">
      <div className="center-heading medal-winners-head">
        <p className="section-label">{heading.eyebrow}</p>
        <h2 id="medal-winners">{heading.title}</h2>
        <p>{heading.subtitle}</p>
        {selectedTier && onClearTier && (
          <div className="medal-filter-reset">
            <button type="button" className="btn outline" onClick={onClearTier}>
              Showing {selectedTier} Medals · Show All Tiers
            </button>
          </div>
        )}
      </div>

      <section className="glass-panel medal-table-shell" aria-label="Medal winners list">
        {rows.length ? (
          <table className="medal-table" aria-labelledby="medal-winners">
            <thead>
              <tr>
                {[
                  "Athlete",
                  "Level",
                  "Medal",
                  "Championship / Event",
                  "Training Centre",
                  "Coach",
                ].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((winner) => (
                <tr key={winner.id}>
                  <td className="medal-athlete-cell">{winner.athlete}</td>
                  <td>
                    <span className="status-pill">{winner.tier}</span>
                  </td>
                  <td>
                    <MedalBadge medal={winner.medal} />
                  </td>
                  <td>{winner.event}</td>
                  <td>{winner.trainingCentre}</td>
                  <td>{winner.coach}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>{`No ${selectedTier ?? ""} medals recorded yet.`}</Empty>
        )}
      </section>
    </section>
  );
}
