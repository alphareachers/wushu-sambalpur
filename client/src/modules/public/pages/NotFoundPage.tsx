import { useEffect } from "react";
import { getHomeContent } from "../../../services/siteContentService";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { siteName } from "../../../shared/constants/navigation";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export function NotFoundPage() {
  const { data: home, loading, error, retry } = useAsyncData(getHomeContent);

  useEffect(() => {
    document.title = `Page Not Found | ${siteName}`;
  }, []);

  if (loading || error || !home) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  return (
    <div className="glass-panel center-block-card">
      <p className="section-label">{home.notFound.eyebrow}</p>
      <h2>{home.notFound.title}</h2>
      <p className="not-found-copy">{home.notFound.subtitle}</p>
      <div className="center-cta">
        <ActionLink to="home">Back to Home</ActionLink>
        <ActionLink to="events" secondary>
          Browse Camps &amp; Events
        </ActionLink>
      </div>
    </div>
  );
}
