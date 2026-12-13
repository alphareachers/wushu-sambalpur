import { getSponsors } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

export function SponsorsSection() {
  const { data: sponsorConfig, loading, error, retry } = useAsyncData(getSponsors);
  if (loading || error || !sponsorConfig) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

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
