import type { ReactNode } from "react";
import type { Entry } from "../../../../types";
import { Cards } from "../../../../shared/components/cards/Cards";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import { pageTitles } from "../../../../shared/constants/navigation";

export function HomePreview({
  id,
  group,
  eyebrow,
  title,
  subtitle,
  items,
  image,
  afterCards,
}: {
  id?: string;
  group: string;
  eyebrow: string;
  title: string;
  subtitle?: string;
  items: Entry[];
  image: string;
  afterCards?: ReactNode;
}) {
  if (!items.length) return null;
  return (
    <section
      id={id}
      className="home-block backdrop-section"
      style={{ backgroundImage: `url(${image})` }}
    >
      <div className="wrap">
        <div className="center-heading">
          <p className="section-label">{eyebrow}</p>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <Cards group={group} items={items} />
        {afterCards}
        <div className="center-cta">
          <ActionLink to={group}>Explore More {pageTitles[group]}</ActionLink>
        </div>
      </div>
    </section>
  );
}
