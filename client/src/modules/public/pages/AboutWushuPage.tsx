import { useState } from "react";
import { getSiteImages } from "../../../services/mediaService";
import { getAboutPageContent, getWushuContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { ScenicBand } from "../../../shared/components/ui/ScenicBand";
import { SectionBackdrop } from "../../../shared/components/ui/SectionBackdrop";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { WushuChronicle } from "../components/wushu/WushuChronicle";
import {
  WushuDetailDrawer,
  type WushuDrawerSelection,
} from "../components/wushu/WushuDetailDrawer";

export function AboutWushuPage() {
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [wushuContent, pageContent, siteImages] = await Promise.all([
      getWushuContent(),
      getAboutPageContent(),
      getSiteImages(),
    ]);
    return { wushuContent, pageCopy: pageContent.wushu, siteImages };
  });
  const [drawerSelection, setDrawerSelection] = useState<WushuDrawerSelection | null>(null);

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
        <SectionBackdrop src={siteImages.taolu} lightSrc={siteImages.lightEnso} />
        <ScenicBand
          image={siteImages.taolu}
          lightImage={siteImages.lightEnso}
          eyebrow={pageCopy.banner.eyebrow}
          title={pageCopy.banner.title}
        >
          <p>{pageCopy.banner.subtitle}</p>
        </ScenicBand>

        <section className="wrap">
          <div className="center-heading chronicle-heading">
            <p className="section-label">{pageCopy.origins.eyebrow}</p>
            <h2 className="section-subhead">{pageCopy.origins.title}</h2>
            <p>{pageCopy.origins.subtitle}</p>
          </div>
          <WushuChronicle
            items={origins}
            onSelectChapter={(index) =>
              setDrawerSelection({ kind: "origin", items: origins, index })
            }
          />
        </section>
      </div>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.dojo} lightSrc={siteImages.lightWave} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.disciplines.eyebrow}</p>
            <h2>{pageCopy.disciplines.title}</h2>
            <p>{pageCopy.disciplines.subtitle}</p>
          </div>
          <div className="type-grid">
            {disciplines.map((disc, index) => (
              <button
                type="button"
                className="type-card type-card-btn"
                key={disc.id}
                aria-label={`Read details about ${disc.title}`}
                onClick={() =>
                  setDrawerSelection({ kind: "discipline", items: disciplines, index })
                }
              >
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
                <div className="type-body">
                  <p className="type-tag">{disc.tag}</p>
                  <h3>{disc.title}</h3>
                  <p>{disc.body}</p>
                  <span className="wushu-read-cue">Explore discipline →</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="backdrop-section">
        <SectionBackdrop src={siteImages.arena} lightSrc={siteImages.lightHero} />
        <div className="wrap">
          <div className="center-heading">
            <p className="section-label">{pageCopy.indiaOdisha.eyebrow}</p>
            <h2>{pageCopy.indiaOdisha.title}</h2>
            <p>{pageCopy.indiaOdisha.subtitle}</p>
          </div>
          <div className="pillars-grid">
            {indiaOdisha.map((block) => (
              <article className="glass-panel" key={block.id}>
                <p className="section-label">{block.badge}</p>
                <h3>{block.title}</h3>
                <p>{block.body}</p>
              </article>
            ))}
          </div>
          <div className="center-cta">
            <ActionLink to="achievements">{pageCopy.achievementsCtaLabel}</ActionLink>
            <ActionLink to="dojos" secondary>
              {pageCopy.dojosCtaLabel}
            </ActionLink>
          </div>
        </div>
      </section>

      <WushuDetailDrawer
        selection={drawerSelection}
        onClose={() => setDrawerSelection(null)}
        onNavigate={(nextIndex) =>
          setDrawerSelection((prev) => (prev ? { ...prev, index: nextIndex } : null))
        }
      />
    </div>
  );
}
