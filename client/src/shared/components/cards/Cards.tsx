import type {
  AchievementItem,
  Dojo,
  EventItem,
  GalleryAlbum,
  Member,
  NewsItem,
  Recognition,
} from "../../../types";
import { Empty } from "../ui/MediaHelpers";
import { DEFAULT_SECTION_LIMIT, useViewMore, ViewMoreButton } from "../ui/ViewMoreControl";
import { DefaultCards } from "./DefaultCards";
import { DojoCards } from "./DojoCards";
import { EventCards } from "./EventCards";
import { GalleryCards } from "./GalleryCards";
import { NewsCards } from "./NewsCards";
import { RecognitionCards } from "./RecognitionCards";

export type CardsProps = (
  | { group: "news"; items: NewsItem[]; list?: boolean }
  | { group: "events"; items: EventItem[]; list?: boolean }
  | { group: "gallery"; items: GalleryAlbum[]; list?: boolean }
  | { group: "dojos"; items: Dojo[]; list?: boolean }
  | { group: "recognitions"; items: Recognition[]; list?: boolean }
  | { group: "achievements"; items: AchievementItem[]; list?: boolean }
  | { group: "members"; items: Member[]; list?: boolean }
) & { limit?: number };

export function Cards(props: CardsProps) {
  const { visible, remaining, hasMore, expanded, toggle } = useViewMore<unknown>(
    props.items,
    props.limit ?? DEFAULT_SECTION_LIMIT,
  );

  if (!props.items.length) {
    return <Empty>No results match this view. Try adjusting your filters.</Empty>;
  }

  let content;
  switch (props.group) {
    case "news":
      content = <NewsCards items={visible as NewsItem[]} />;
      break;
    case "events":
      content = <EventCards items={visible as EventItem[]} list={props.list} />;
      break;
    case "gallery":
      content = <GalleryCards items={visible as GalleryAlbum[]} />;
      break;
    case "dojos":
      content = <DojoCards items={visible as Dojo[]} />;
      break;
    case "recognitions":
      content = <RecognitionCards items={visible as Recognition[]} />;
      break;
    default:
      content = (
        <DefaultCards
          group={props.group}
          items={visible as AchievementItem[] | Member[]}
          list={props.list}
        />
      );
      break;
  }

  return (
    <>
      {content}
      <ViewMoreButton
        hasMore={hasMore}
        expanded={expanded}
        remaining={remaining}
        onToggle={toggle}
      />
    </>
  );
}
