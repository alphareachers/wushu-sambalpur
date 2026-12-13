import { useState } from "react";
import { contactSettings } from "../../../config/siteSettings";
import { Icon } from "../ui/Icon";

export function ContactDetails({ full = false }: { full?: boolean }) {
  const [social, setSocial] = useState("");
  return (
    <>
      <dl className="contact-details">
        <div>
          <dt>Address</dt>
          <dd>
            {full && contactSettings.fullAddressPrefix}
            {contactSettings.shortAddress}
            {full && contactSettings.fullAddressSuffix}
          </dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${contactSettings.email}`}>{contactSettings.email}</a>
          </dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            <a href={`tel:${contactSettings.phoneHref}`}>{contactSettings.phoneDisplay}</a>
          </dd>
        </div>
        {full && (
          <div>
            <dt>Office Hours</dt>
            <dd>{contactSettings.officeHours}</dd>
          </div>
        )}
      </dl>
      {full && <h3 className="mt-5">Official Social Handles</h3>}
      <div className="social-actions" aria-label="Social platforms">
        {contactSettings.socialPlatforms.map((platform) => (
          <button
            className="icon"
            type="button"
            key={platform}
            aria-label={`${platform} account information`}
            onClick={() => setSocial(platform)}
          >
            <Icon kind={platform.toLowerCase()} />
          </button>
        ))}
      </div>
      <output className="block social-feedback">
        {social && `A verified ${social} link hasn’t been provided for this prototype.`}
      </output>
    </>
  );
}
