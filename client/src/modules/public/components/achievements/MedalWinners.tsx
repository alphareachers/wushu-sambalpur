import { getMedalWinners } from "../../../../services/achievementsService";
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
  const { data: medalWinners, loading, error, retry } = useAsyncData(getMedalWinners);
  if (loading || error || !medalWinners) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  const rows = selectedTier ? medalWinners.filter((w) => w.tier === selectedTier) : medalWinners;
  return (
    <section className="mt-8" aria-labelledby="medal-winners">
      <div className="center-heading mb-6">
        <p className="section-label">Roll of Honour</p>
        <h2 id="medal-winners">Medal Winners</h2>
        <p>Champions of the Lei Tai and Taolu mat representing Sambalpur.</p>
        {selectedTier && onClearTier && (
          <div className="mt-3">
            <button type="button" className="btn outline" onClick={onClearTier}>
              Showing {selectedTier} Medals · Show All Tiers
            </button>
          </div>
        )}
      </div>

      <section className="glass-panel table-shell overflow-x-auto" aria-label="Medal winners list">
        {rows.length ? (
          <table className="w-full min-w-[640px] text-left" aria-labelledby="medal-winners">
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
                  <th key={label} scope="col" className="px-4 py-3">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((winner) => (
                <tr key={winner.id}>
                  <td className="px-4 py-3 font-bold">{winner.athlete}</td>
                  <td className="px-4 py-3">
                    <span className="status-pill">{winner.tier}</span>
                  </td>
                  <td className="px-4 py-3">
                    <MedalBadge medal={winner.medal} />
                  </td>
                  <td className="px-4 py-3">{winner.event}</td>
                  <td className="px-4 py-3">{winner.trainingCentre}</td>
                  <td className="px-4 py-3">{winner.coach}</td>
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
