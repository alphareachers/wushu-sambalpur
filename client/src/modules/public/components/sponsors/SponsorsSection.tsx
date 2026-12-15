import { useState } from "react";
import { sponsorSettings } from "../../../../config/siteSettings";
import { getSponsors } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";

const SPONSORS_STORAGE_KEY = "wushu-sambalpur-sponsors-visible";

function getInitialVisibility(): boolean {
  if (!sponsorSettings.enabled) return false;
  try {
    const saved = window.localStorage.getItem(SPONSORS_STORAGE_KEY);
    if (saved === "hidden") return false;
    if (saved === "visible") return true;
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }
  return sponsorSettings.enabled;
}

export function SponsorsSection() {
  const { data: sponsorConfig, loading, error, retry } = useAsyncData(getSponsors);
  const [visible, setVisible] = useState(getInitialVisibility);

  if (loading || error || !sponsorConfig) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  function toggleVisibility() {
    setVisible((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(SPONSORS_STORAGE_KEY, next ? "visible" : "hidden");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  return (
    <section
      className={`sponsor-band${visible ? "" : " is-collapsed"}`}
      aria-labelledby="sponsor-title"
    >
      <div className="wrap sponsor-inner">
        {visible ? (
          <>
            <div className="sponsor-label">
              <span className="sponsor-kicker">{sponsorConfig.eyebrow}</span>
              <strong id="sponsor-title">{sponsorConfig.title}</strong>
            </div>
            <div id="sponsor-strip-content" className="sponsor-strip-frame">
              <img src={sponsorConfig.image} alt={sponsorConfig.alt} />
            </div>
          </>
        ) : (
          <p id="sponsor-title" className="sponsor-collapsed-note">
            {sponsorConfig.hiddenNotice}
          </p>
        )}
        <button
          type="button"
          className="sponsor-toggle-btn"
          aria-expanded={visible}
          aria-controls="sponsor-strip-content"
          onClick={toggleVisibility}
        >
          {visible ? sponsorConfig.hideLabel : sponsorConfig.showLabel}
        </button>
      </div>
    </section>
  );
}
