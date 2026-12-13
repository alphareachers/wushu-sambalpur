import { contentService } from "../../../../services/contentService";

export function ChampionshipSpotlight() {
  const achievementHighlight = contentService.getAchievementHighlight();
  return (
    <article className="championship-spotlight glass-panel mb-10">
      <img
        src={achievementHighlight.image.src}
        alt={achievementHighlight.image.alt}
        className="spotlight-image"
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
