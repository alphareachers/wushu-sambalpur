import { getHomeContent } from "../../../services/siteContentService";
import { navLinks, pageTitles, siteName } from "../../constants/navigation";
import { useAsyncData } from "../../hooks/useAsyncData";
import { href } from "../../utils/routing";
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
              <a key={item.key} href={href(item.key)}>
                {item.label}
              </a>
            ))}
          </div>
          <div>
            <strong>{footerCopy?.exploreTitle ?? "Explore"}</strong>
            {secondaryFooterLinks.map((item) => (
              <a key={item.key} href={href(item.key)}>
                {item.label}
              </a>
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
        </div>
      </div>
    </footer>
  );
}
