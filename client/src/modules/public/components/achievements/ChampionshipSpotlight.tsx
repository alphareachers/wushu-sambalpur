import { getAchievementHighlight } from "../../../../services/achievementsService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function ChampionshipSpotlight() {
  const {
    data: achievementHighlight,
    loading,
    error,
    retry,
  } = useAsyncData(getAchievementHighlight);
  if (loading || error || !achievementHighlight) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }
  return (
    <article className="championship-spotlight glass-panel mb-10">
      <img
        src={achievementHighlight.image.src}
        alt={achievementHighlight.image.alt}
        className="spotlight-image"
        loading="lazy"
        decoding="async"
      />
      <div className="spotlight-body">
        <p className="section-label">{achievementHighlight.eyebrow}</p>
        <div className="spotlight-tally">{achievementHighlight.medalSummary}</div>
        <p className="spotlight-sub">{achievementHighlight.subSummary}</p>
        <dl className="spotlight-meta">
          <div>
            <dt>Event</dt>
            <dd>{achievementHighlight.event}</dd>
          </div>
          <div>
            <dt>Season</dt>
            <dd>{achievementHighlight.date}</dd>
          </div>
          <div>
            <dt>Venues</dt>
            <dd>{achievementHighlight.venue}</dd>
          </div>
          <div>
            <dt>Sanctioned By</dt>
            <dd>{achievementHighlight.organisedBy}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}
