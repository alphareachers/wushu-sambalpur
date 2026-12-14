import type { BannerAlignment } from "../../../../types";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import { SectionBackdrop } from "../../../../shared/components/ui/SectionBackdrop";

export function HomePortal({
  id,
  to,
  eyebrow,
  title,
  text,
  ctaLabel = "Discover More",
  image,
  lightImage,
  lightAlign = "right",
}: {
  id?: string;
  to: string;
  eyebrow: string;
  title: string;
  text: string;
  ctaLabel?: string;
  image: string;
  lightImage?: string;
  lightAlign?: BannerAlignment;
}) {
  return (
    <section id={id} className={`home-portal centered light-align-${lightAlign}`}>
      <SectionBackdrop src={image} lightSrc={lightImage} />
      <div className="wrap">
        <div className="glass-panel">
          <p className="section-label">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="mx-auto">{text}</p>
          <ActionLink to={to}>{ctaLabel}</ActionLink>
        </div>
      </div>
    </section>
  );
}
