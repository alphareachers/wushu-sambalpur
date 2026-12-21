import { Link } from "react-router-dom";
import { getPrivacyPolicyContent } from "../../../services/siteContentService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { routePath } from "../../../shared/utils/routing";

export function PrivacyPage() {
  const { data, loading, error, retry } = useAsyncData(getPrivacyPolicyContent);

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  return (
    <div className="narrow-container section-stack">
      <section className="glass-panel">
        <p className="section-label">{data.eyebrow}</p>
        <h2>{data.title}</h2>
        <p className="contact-subtitle">
          {data.intro} (Last updated: {data.lastUpdated})
        </p>

        <div className="privacy-sections">
          {data.sections.map((sec) => (
            <article className="glass-card privacy-card" key={sec.id}>
              <span className="eyebrow">{sec.badge}</span>
              <h3>{sec.title}</h3>
              <ul className="privacy-list">
                {sec.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="glass-panel faq-cta-card">
        <p className="section-label">{data.grievanceHeading}</p>
        <p className="faq-cta-copy">{data.grievanceBody}</p>
        <Link className="btn primary" to={routePath("contact#enquiry-form")}>
          Contact District Office <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}
