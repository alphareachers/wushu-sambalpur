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
}: {
  id?: string;
  to: string;
  eyebrow: string;
  title: string;
  text: string;
  ctaLabel?: string;
  image: string;
}) {
  return (
    <section id={id} className="home-portal centered">
      <SectionBackdrop src={image} />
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
