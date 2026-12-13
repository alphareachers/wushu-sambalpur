import { pageTitles, siteName } from "../../constants/navigation";
import { href } from "../../utils/routing";
import { Brand } from "./Brand";
import { ContactDetails } from "./ContactDetails";

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Brand />
            <p>
              Official district governing body for Taolu &amp; Sanda Wushu in Sambalpur, Odisha.
            </p>
          </div>
          <div>
            <strong>Quick Links</strong>
            {["home", "about", "wushu", "news", "events", "gallery", "contact"].map((key) => (
              <a key={key} href={href(key)}>
                {pageTitles[key]}
              </a>
            ))}
          </div>
          <div>
            <strong>Explore</strong>
            {["achievements", "dojos", "members", "recognitions", "testimonials", "faqs"].map(
              (key) => (
                <a key={key} href={href(key)}>
                  {pageTitles[key]}
                </a>
              ),
            )}
          </div>
          <div>
            <strong>Contact</strong>
            <ContactDetails />
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 {siteName}. All Rights Reserved.</span>
        </div>
      </div>
    </footer>
  );
}
