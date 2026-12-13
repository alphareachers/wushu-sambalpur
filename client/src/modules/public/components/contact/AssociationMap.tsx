import { contactSettings } from '../../../../config/siteSettings'
import { isSafeUrl } from '../../../../shared/utils/security'

export function AssociationMap() {
  const safeExternalUrl = isSafeUrl(contactSettings.mapExternalUrl) ? contactSettings.mapExternalUrl : '#'
  const safeEmbedUrl = isSafeUrl(contactSettings.mapEmbedUrl) ? contactSettings.mapEmbedUrl : 'about:blank'

  return (
    <section className="glass-panel map-card" aria-labelledby="association-map-heading">
      <div className="map-card-head">
        <div>
          <p className="section-label">Directions</p>
          <h3 id="association-map-heading">Location Map</h3>
        </div>
        <a
          className="text-link"
          href={safeExternalUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open Maps ↗
        </a>
      </div>
      <div className="map-frame-wrap">
        <iframe
          title="Sambalpur Wushu District Association Location Map"
          src={safeEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-popups"
        />
      </div>
    </section>
  )
}
