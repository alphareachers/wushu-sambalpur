import { getSiteImages } from "../../../services/mediaService";
import { getWushuContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export function AboutWushuPage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [wushuContent, siteImages] = await Promise.all([getWushuContent(), getSiteImages()]);
    return { wushuContent, siteImages };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const {
    wushuContent: { origins, disciplines, indiaOdisha },
    siteImages,
  } = data;

  return (
    <div className="story-page">
      <div
        className="story-hero-band backdrop-section"
        style={{ backgroundImage: `url(${siteImages.taolu})` }}
      >
        <ScenicBand image={siteImages.taolu} eyebrow="Know the Sport" title="About Wushu">
          <p>
            Where ancient Chinese martial tradition ignites modern competitive motion across Taolu,
            Sanda, Traditional Kung Fu, and Group synchronized forms.
          </p>
        </ScenicBand>

        <section className="wrap">
          <div className="center-heading">
            <p className="section-label">When &amp; Where It Started</p>
            <h2>Origins &amp; History</h2>
            <p>
              Centuries of martial heritage in China evolving into IWUF’s global sporting arena.
            </p>
          </div>
          <div className="timeline">
            {origins.map((item) => (
              <article className="glass-card text-center" key={item.title}>
                <span className="timeline-era">{item.era}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="backdrop-section" style={{ backgroundImage: `url(${siteImages.dojo})` }}>
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Disciplines</p>
            <h2>Types of Wushu</h2>
            <p>
              Four expressions, one martial spirit: Taolu forms, Sanda combat, Traditional Kung Fu,
              and Group Wushu.
            </p>
          </div>
          <div className="type-grid">
            {disciplines.map((disc) => (
              <article className="type-card" key={disc.title}>
                <div
                  className="type-image"
                  style={{
                    backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.04),rgba(0,0,0,.35)),url(${disc.image.src})`,
                  }}
                >
                  <span className="type-badge">{disc.number}</span>
                </div>
                <div className="type-body text-center">
                  <p className="type-tag">{disc.tag}</p>
                  <h3>{disc.title}</h3>
                  <p>{disc.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="backdrop-section" style={{ backgroundImage: `url(${siteImages.arena})` }}>
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">National &amp; State Standing</p>
            <h2>India &amp; Odisha in Wushu</h2>
            <p>
              A rising force on Asian and national mats with Odisha and Sambalpur athletes on the
              podium.
            </p>
          </div>
          <div className="pillars-grid">
            {indiaOdisha.map((block) => (
              <article className="glass-panel text-center" key={block.badge}>
                <p className="section-label">{block.badge}</p>
                <h3>{block.title}</h3>
                <p className="mx-auto">{block.body}</p>
              </article>
            ))}
          </div>
          <div className="center-cta flex-wrap gap-3">
            <ActionLink to="achievements">See Sambalpur Podiums</ActionLink>
            <ActionLink to="dojos" secondary>
              Start Training Today
            </ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
