import type { ReactNode } from "react";
import { Cards } from "../../../../shared/components/cards/Cards";
import { ActionLink } from "../../../../shared/components/ui/ActionLink";
import { SectionBackdrop } from "../../../../shared/components/ui/SectionBackdrop";
import { pageTitles } from "../../../../shared/constants/navigation";
import type { Dojo, EventItem, GalleryAlbum, NewsItem } from "../../../../types";

type HomePreviewGroupProps =
  | { group: "news"; items: NewsItem[] }
  | { group: "events"; items: EventItem[] }
  | { group: "gallery"; items: GalleryAlbum[] }
  | { group: "dojos"; items: Dojo[] };

export function HomePreview(
  props: HomePreviewGroupProps & {
    id?: string;
    eyebrow: string;
    title: string;
    subtitle?: string;
    image: string;
    lightImage?: string;
    afterCards?: ReactNode;
  },
) {
  if (!props.items.length) return null;

  function renderCards() {
    switch (props.group) {
      case "news":
        return <Cards group="news" items={props.items} />;
      case "events":
        return <Cards group="events" items={props.items} />;
      case "gallery":
        return <Cards group="gallery" items={props.items} />;
      case "dojos":
        return <Cards group="dojos" items={props.items} />;
    }
  }

  return (
    <section id={props.id} className="home-block backdrop-section">
      <SectionBackdrop src={props.image} lightSrc={props.lightImage} />
      <div className="wrap">
        <div className="center-heading">
          <p className="section-label">{props.eyebrow}</p>
          <h2>{props.title}</h2>
          {props.subtitle && <p>{props.subtitle}</p>}
        </div>
        {renderCards()}
        {props.afterCards}
        <div className="center-cta">
          <ActionLink to={props.group}>Explore More {pageTitles[props.group]}</ActionLink>
        </div>
      </div>
    </section>
  );
}
