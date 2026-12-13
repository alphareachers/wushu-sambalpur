import { getSiteImages } from "../../../services/mediaService";
import { getAboutContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { TestimonialsSection } from "../components/about/TestimonialsSection";

export function AboutPage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [aboutContent, siteImages] = await Promise.all([getAboutContent(), getSiteImages()]);
    return { aboutContent, siteImages };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const {
    aboutContent: { pillars, visionMission, timeline, programs, pathway },
    siteImages,
  } = data;

  return (
    <div className="story-page">
      <div
        className="story-hero-band backdrop-section"
        style={{ backgroundImage: `url(${siteImages.dojo})` }}
      >
        <ScenicBand image={siteImages.dojo} eyebrow="District Body" title="About Our Association">
          <p>
            Rooted in Sambalpur and built for the next champion across Sanda, Taolu, seasonal camps,
            and state-to-national selection pathways.
          </p>
        </ScenicBand>

        <section className="wrap story-grid">
          {pillars.map((pillar) => (
            <article className="glass-card text-center" key={pillar.number}>
              <span>{pillar.number}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.body}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="backdrop-section" style={{ backgroundImage: `url(${siteImages.taolu})` }}>
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Purpose &amp; Direction</p>
            <h2>Vision, Mission &amp; Values</h2>
            <p>
              The guiding principles shaping every training camp, referee decision, and championship
              bout.
            </p>
          </div>
          <div className="vmv-grid">
            <article className="glass-panel text-center">
              <p className="section-label">{visionMission.vision.eyebrow}</p>
              <h3>{visionMission.vision.title}</h3>
              <p className="mx-auto">{visionMission.vision.body}</p>
            </article>
            <article className="glass-panel text-center">
              <p className="section-label">{visionMission.mission.eyebrow}</p>
              <h3>{visionMission.mission.title}</h3>
              <p className="mx-auto">{visionMission.mission.body}</p>
            </article>
          </div>
          <div className="values-grid mt-6">
            {visionMission.values.map((val) => (
              <article className="glass-card text-center" key={val.code}>
                <span>{val.code}</span>
                <h3>{val.name}</h3>
                <p>{val.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="backdrop-section"
        style={{ backgroundImage: `url(${siteImages.traditional})` }}
      >
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Our Evolution</p>
            <h2>Our Timeline</h2>
            <p>
              How Sambalpur Wushu started, evolved over the years, and grew into today’s 450+
              athlete network.
            </p>
          </div>
          <div className="milestone-timeline">
            {timeline.map((step, idx) => (
              <article className="milestone-row" key={step.year}>
                <div className="milestone-marker" aria-hidden="true">
                  <span>0{idx + 1}</span>
                </div>
                <div className="glass-panel milestone-card">
                  <div className="milestone-meta">
                    <span className="milestone-year">{step.year}</span>
                    <span className="status-pill">{step.tag}</span>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="backdrop-section" style={{ backgroundImage: `url(${siteImages.camp})` }}>
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">How We Train</p>
            <h2>Operating Pillars</h2>
            <p>
              Train with purpose and compete with integrity across grassroots and technical camps.
            </p>
          </div>
          <div className="pillars-grid">
            {programs.map((prog) => (
              <article className="glass-card text-center" key={prog.title}>
                <h3>{prog.title}</h3>
                <p>{prog.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="backdrop-section"
        style={{ backgroundImage: `url(${siteImages.training})` }}
      >
        <div className="wrap">
          <TestimonialsSection />
        </div>
      </section>

      <section className="backdrop-section" style={{ backgroundImage: `url(${siteImages.arena})` }}>
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">Athlete Progression</p>
            <h2>Athlete Pathway</h2>
            <p>
              A transparent progression from neighborhood dojos to Odisha State and Indian national
              arenas.
            </p>
          </div>
          <div className="pathway-grid">
            {pathway.map(([step, heading, detail]) => (
              <article className="glass-card text-center" key={step}>
                <span>{step}</span>
                <h3>{heading}</h3>
                <p>{detail}</p>
              </article>
            ))}
          </div>
          <div className="center-cta flex-wrap gap-3">
            <ActionLink to="dojos">Find a Training Dojo</ActionLink>
            <ActionLink to="members" secondary>
              View Leadership Tree
            </ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
