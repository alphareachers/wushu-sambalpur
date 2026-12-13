import { getSiteContact } from "../../../../services/siteContentService";
import { AsyncStatus } from "../../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../../shared/hooks/useAsyncData";
import { isSafeUrl } from "../../../../shared/utils/security";

export function AssociationMap() {
  const { data: contact, loading, error, retry } = useAsyncData(getSiteContact);
  if (loading || error || !contact) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const safeExternalUrl = isSafeUrl(contact.mapExternalUrl) ? contact.mapExternalUrl : "#";
  const safeEmbedUrl = isSafeUrl(contact.mapEmbedUrl) ? contact.mapEmbedUrl : "about:blank";

  return (
    <section className="glass-panel map-card" aria-labelledby="association-map-heading">
      <div className="map-card-head">
        <div>
          <p className="section-label">{contact.mapSection.eyebrow}</p>
          <h3 id="association-map-heading">{contact.mapSection.title}</h3>
        </div>
        <a className="text-link" href={safeExternalUrl} target="_blank" rel="noopener noreferrer">
          {contact.mapSection.linkLabel}
        </a>
      </div>
      <div className="map-frame-wrap">
        <iframe
          title={contact.mapSection.iframeTitle}
          src={safeEmbedUrl}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-popups"
        />
      </div>
    </section>
  );
}
