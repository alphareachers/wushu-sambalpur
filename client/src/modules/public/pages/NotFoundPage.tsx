import { useEffect } from "react";
import { ActionLink } from "../../../shared/components/ui/ActionLink";
import { siteName } from "../../../shared/constants/navigation";

export function NotFoundPage() {
  useEffect(() => {
    document.title = `Page Not Found | ${siteName}`;
  }, []);

  return (
    <div className="glass-panel text-center">
      <p className="section-label">404</p>
      <h2>Page Not Found</h2>
      <p className="mx-auto mb-6">
        The page you requested does not exist or may have moved. Use the links below to continue
        exploring Sambalpur Wushu.
      </p>
      <div className="center-cta flex-wrap gap-3">
        <ActionLink to="home">Back to Home</ActionLink>
        <ActionLink to="events" secondary>
          Browse Camps &amp; Events
        </ActionLink>
      </div>
    </div>
  );
}
