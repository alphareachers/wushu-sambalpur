import { useState } from "react";
import { Link } from "react-router-dom";
import { getHomeContent } from "../../../services/siteContentService";
import { navLinks, pageTitles, siteName } from "../../constants/navigation";
import { useAsyncData } from "../../hooks/useAsyncData";
import { routePath } from "../../utils/routing";
import { PrivacyTermsModal } from "../modals/PrivacyTermsModal";
import { Brand } from "./Brand";
import { ContactDetails } from "./ContactDetails";

const primaryFooterLinks = navLinks
  .filter(([, ...children]) => children.length === 0)
  .map(([key]) => ({ key, label: pageTitles[key] }));

const secondaryFooterLinks = [
  { key: "wushu", label: pageTitles.wushu },
  ...navLinks.flatMap(([, ...children]) =>
    children.map((child) => {
      const [label, key] = child.split("|");
      return { key, label };
    }),
  ),
];

const currentYear = new Date().getFullYear();

export function SiteFooter() {
  const { data: homeData } = useAsyncData(getHomeContent);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const footerCopy = homeData?.footer;

  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            {footerCopy?.tagline && <p>{footerCopy.tagline}</p>}
          </div>
          <div>
            <strong>{footerCopy?.quickLinksTitle ?? "Quick Links"}</strong>
            {primaryFooterLinks.map((item) => (
              <Link key={item.key} to={routePath(item.key)}>
                {item.label}
              </Link>
            ))}
          </div>
          <div>
            <strong>{footerCopy?.exploreTitle ?? "Explore"}</strong>
            {secondaryFooterLinks.map((item) => (
              <Link key={item.key} to={routePath(item.key)}>
                {item.label}
              </Link>
            ))}
          </div>
          <div>
            <strong>{footerCopy?.contactTitle ?? "Contact"}</strong>
            <ContactDetails />
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {currentYear} {siteName}. All Rights Reserved.
          </span>
          <button
            type="button"
            className="footer-privacy-link"
            onClick={() => setPrivacyModalOpen(true)}
          >
            {pageTitles.privacy}
          </button>
        </div>
      </div>
      <PrivacyTermsModal open={privacyModalOpen} onClose={() => setPrivacyModalOpen(false)} />
    </footer>
  );
}
