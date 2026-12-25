import { getSiteImages } from "../../../services/mediaService";
import { getAboutContent, getAboutPageContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { SectionBackdrop } from "../../../shared/components/ui/SectionBackdrop";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { TestimonialsSection } from "../components/about/TestimonialsSection";

export function AboutPage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [aboutContent, pageContent, siteImages] = await Promise.all([
      getAboutContent(),
      getAboutPageContent(),
      getSiteImages(),
    ]);
    return { aboutContent, pageCopy: pageContent.about, siteImages };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const {
    aboutContent: { pillars, visionMission, timeline, programs, pathway },
    pageCopy,
    siteImages,
  } = data;

  return (
    <div className="story-page">
      <div className="story-hero-band backdrop-section">
        <SectionBackdrop src={siteImages.dojo} lightSrc={siteImages.lightHero} />
        <ScenicBand
          image={siteImages.dojo}
          lightImage={siteImages.lightHero}
          eyebrow={pageCopy.banner.eyebrow}
          title={pageCopy.banner.title}
        >
          <p>{pageCopy.banner.subtitle}</p>
        </ScenicBand>

        <section className="wrap story-grid">
          {pillars.map((pillar) => (
            <article className="glass-card" key={pillar.id}>
              <span>{pillar.number}</span>
              <h3>{pillar.title}</h3>
              <p>{pillar.body}</p>
            </article>
          ))}
        </section>
      </div>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.taolu} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.visionMission.eyebrow}</p>
            <h2>{pageCopy.visionMission.title}</h2>
            <p>{pageCopy.visionMission.subtitle}</p>
          </div>
          <div className="vmv-grid">
            <article className="glass-panel">
              <p className="section-label">{visionMission.vision.eyebrow}</p>
              <h3>{visionMission.vision.title}</h3>
              <p>{visionMission.vision.body}</p>
            </article>
            <article className="glass-panel">
              <p className="section-label">{visionMission.mission.eyebrow}</p>
              <h3>{visionMission.mission.title}</h3>
              <p>{visionMission.mission.body}</p>
            </article>
          </div>
          <div className="values-band">
            <div className="center-heading">
              <p className="section-label">{pageCopy.coreValues.eyebrow}</p>
              <h2>{pageCopy.coreValues.title}</h2>
              <p>{pageCopy.coreValues.subtitle}</p>
            </div>
            <div className="values-grid">
              {visionMission.values.map((val) => (
                <article className="glass-card" key={val.id}>
                  <span>{val.code}</span>
                  <h3>{val.name}</h3>
                  <p>{val.detail}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.traditional} lightSrc={siteImages.lightEnso} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.timeline.eyebrow}</p>
            <h2>{pageCopy.timeline.title}</h2>
            <p>{pageCopy.timeline.subtitle}</p>
          </div>
          <div className="milestone-timeline">
            {timeline.map((step, idx) => (
              <article className="milestone-row" key={step.id}>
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

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.camp} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.pillars.eyebrow}</p>
            <h2>{pageCopy.pillars.title}</h2>
            <p>{pageCopy.pillars.subtitle}</p>
          </div>
          <div className="pillars-grid">
            {programs.map((prog) => (
              <article className="glass-card" key={prog.id}>
                <h3>{prog.title}</h3>
                <p>{prog.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.training} lightSrc={siteImages.lightHero} />
        <div className="wrap">
          <TestimonialsSection />
          <div className="center-cta">
            <ActionLink to="testimonials">Share Your Testimonial</ActionLink>
          </div>
        </div>
      </section>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.arena} lightSrc={siteImages.lightEnso} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.pathway.eyebrow}</p>
            <h2>{pageCopy.pathway.title}</h2>
            <p>{pageCopy.pathway.subtitle}</p>
          </div>
          <div className="pathway-grid">
            {pathway.map((item) => (
              <article className="glass-card" key={item.id}>
                <span>{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
          <div className="center-cta">
            <ActionLink to="dojos">{pageCopy.dojosCtaLabel}</ActionLink>
            <ActionLink to="members" secondary>
              {pageCopy.membersCtaLabel}
            </ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
