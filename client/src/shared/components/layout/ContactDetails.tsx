import { useState } from "react";
import { getSiteContact } from "../../../services/siteContentService";
import { useAsyncData } from "../../hooks/useAsyncData";
import { notify } from "../../notifications/notify";
import { AsyncStatus } from "../ui/AsyncStatus";
import { Icon } from "../ui/Icon";

export function ContactDetails({ full = false }: { full?: boolean }) {
  const [social, setSocial] = useState("");
  const { data: contact, loading, error, retry } = useAsyncData(getSiteContact);
  if (loading || error || !contact) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  return (
    <>
      <dl className="contact-details">
        <div>
          <dt>Address</dt>
          <dd>
            {full && contact.fullAddressPrefix}
            {contact.shortAddress}
            {full && contact.fullAddressSuffix}
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>{" "}
            <span className="muted">(Sample Contact Email)</span>
          </dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            <a href={`tel:${contact.phoneHref}`}>{contact.phoneDisplay}</a>
          </dd>
        </div>
        {full && (
          <div>
            <dt>Office Hours</dt>
            <dd>{contact.officeHours}</dd>
          </div>
        )}
      </dl>
      {full && <h3 className="social-heading">Official Social Handles</h3>}
      <div className="social-actions" aria-label="Social platforms">
        {contact.socialPlatforms.map((platform) => (
          <button
            className="icon"
            type="button"
            key={platform}
            aria-label={`${platform} account information`}
            onClick={() => {
              setSocial(platform);
              notify.info(`A verified ${platform} link hasn’t been provided for this prototype.`);
            }}
          >
            <Icon kind={platform.toLowerCase()} />
          </button>
        ))}
      </div>
      <output className="social-feedback">
        {social && `A verified ${social} link hasn’t been provided for this prototype.`}
      </output>
    </>
  );
}
