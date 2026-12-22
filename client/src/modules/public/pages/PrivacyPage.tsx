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
    <div className="narrow-container">
      <article className="glass-panel privacy-doc">
        <header className="privacy-doc-head">
          <p className="section-label">{data.eyebrow}</p>
          <h2>{data.title}</h2>
          <p className="privacy-terms-intro">
            {data.intro} <span className="muted">(Last updated: {data.lastUpdated})</span>
          </p>
        </header>

        <div className="privacy-prose-list">
          {data.sections.map((sec) => (
            <section className="privacy-prose-block" key={sec.id}>
              <h3>{sec.title}</h3>
              <ul>
                {sec.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="privacy-doc-foot">
          <div>
            <strong>{data.grievanceHeading}</strong>
            <p className="privacy-doc-note">{data.grievanceBody}</p>
          </div>
          <Link className="btn primary" to={routePath("contact#enquiry-form")}>
            Contact District Office <span aria-hidden="true">→</span>
          </Link>
        </footer>
      </article>
    </div>
  );
}
