import {
  getPublicSiteSettings,
  getSponsors,
  isSponsorVisibleOnPage,
} from "../../../../services/siteContentService";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function SponsorsSection({ page }: { page: string }) {
  const { data, loading, error } = useAsyncData(async () => {
    const [sponsorConfig, siteSettings] = await Promise.all([
      getSponsors(),
      getPublicSiteSettings(),
    ]);
    return { sponsorConfig, siteSettings };
  }, [page]);

  if (loading || error || !data) return null;
  if (!isSponsorVisibleOnPage(data.siteSettings, page)) return null;

  const { sponsorConfig } = data;
  return (
    <section className="sponsor-band" aria-labelledby="sponsor-title">
      <div className="wrap sponsor-inner">
        <div className="sponsor-label">
          <span className="sponsor-kicker">{sponsorConfig.eyebrow}</span>
          <strong id="sponsor-title">{sponsorConfig.title}</strong>
        </div>
        <div className="sponsor-strip-frame">
          <img src={sponsorConfig.image} alt={sponsorConfig.alt} />
        </div>
      </div>
    </section>
  );
}
