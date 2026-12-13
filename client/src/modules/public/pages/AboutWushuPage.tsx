import { getSiteImages } from "../../../services/mediaService";
import { getAboutPageContent, getWushuContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { SectionBackdrop } from "../../../shared/components/ui/SectionBackdrop";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export function AboutWushuPage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [wushuContent, pageContent, siteImages] = await Promise.all([
      getWushuContent(),
      getAboutPageContent(),
      getSiteImages(),
    ]);
    return { wushuContent, pageCopy: pageContent.wushu, siteImages };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const {
    wushuContent: { origins, disciplines, indiaOdisha },
    pageCopy,
    siteImages,
  } = data;

  return (
    <div className="story-page">
      <div className="story-hero-band backdrop-section">
        <SectionBackdrop src={siteImages.taolu} />
        <ScenicBand
          image={siteImages.taolu}
          eyebrow={pageCopy.banner.eyebrow}
          title={pageCopy.banner.title}
        >
          <p>{pageCopy.banner.subtitle}</p>
        </ScenicBand>

        <section className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.origins.eyebrow}</p>
            <h2>{pageCopy.origins.title}</h2>
            <p>{pageCopy.origins.subtitle}</p>
          </div>
          <div className="timeline">
            {origins.map((item) => (
              <article className="glass-card text-center" key={item.id}>
                <span className="timeline-era">{item.era}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      </div>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.dojo} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.disciplines.eyebrow}</p>
            <h2>{pageCopy.disciplines.title}</h2>
            <p>{pageCopy.disciplines.subtitle}</p>
          </div>
          <div className="type-grid">
            {disciplines.map((disc) => (
              <article className="type-card" key={disc.id}>
                <div className="type-image">
                  <img
                    className="type-image-img"
                    src={disc.image.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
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

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.arena} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.indiaOdisha.eyebrow}</p>
            <h2>{pageCopy.indiaOdisha.title}</h2>
            <p>{pageCopy.indiaOdisha.subtitle}</p>
          </div>
          <div className="pillars-grid">
            {indiaOdisha.map((block) => (
              <article className="glass-panel text-center" key={block.id}>
                <p className="section-label">{block.badge}</p>
                <h3>{block.title}</h3>
                <p className="mx-auto">{block.body}</p>
              </article>
            ))}
          </div>
          <div className="center-cta flex-wrap gap-3">
            <ActionLink to="achievements">{pageCopy.achievementsCtaLabel}</ActionLink>
            <ActionLink to="dojos" secondary>
              {pageCopy.dojosCtaLabel}
            </ActionLink>
          </div>
        </div>
      </section>
    </div>
  );
}
