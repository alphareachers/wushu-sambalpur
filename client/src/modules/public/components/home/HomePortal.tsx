import { ActionLink } from "../../../../shared/components/ui/ActionLink";

export function HomePortal({
  id,
  to,
  eyebrow,
  title,
  text,
  image,
}: {
  id?: string;
  to: string;
  eyebrow: string;
  title: string;
  text: string;
  image: string;
}) {
  return (
    <section id={id} className="home-portal centered" style={{ backgroundImage: `url(${image})` }}>
      <div className="wrap">
        <div className="glass-panel">
          <p className="section-label">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="mx-auto">{text}</p>
          <ActionLink to={to}>Discover More</ActionLink>
        </div>
      </div>
    </section>
  );
}
