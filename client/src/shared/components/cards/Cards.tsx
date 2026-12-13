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
import { DefaultCards } from "./DefaultCards";
import { DojoCards } from "./DojoCards";
import { EventCards } from "./EventCards";
import { GalleryCards } from "./GalleryCards";
import { NewsCards } from "./NewsCards";
import { RecognitionCards } from "./RecognitionCards";

export type CardsProps =
  | { group: "news"; items: NewsItem[]; list?: boolean }
  | { group: "events"; items: EventItem[]; list?: boolean }
  | { group: "gallery"; items: GalleryAlbum[]; list?: boolean }
  | { group: "dojos"; items: Dojo[]; list?: boolean }
  | { group: "recognitions"; items: Recognition[]; list?: boolean }
  | { group: "achievements"; items: AchievementItem[]; list?: boolean }
  | { group: "members"; items: Member[]; list?: boolean };

export function Cards(props: CardsProps) {
  if (!props.items.length) {
    return <Empty>No results match this view. Try adjusting your filters.</Empty>;
  }

  switch (props.group) {
    case "news":
      return <NewsCards items={props.items} />;
    case "events":
      return <EventCards items={props.items} list={props.list} />;
    case "gallery":
      return <GalleryCards items={props.items} />;
    case "dojos":
      return <DojoCards items={props.items} />;
    case "recognitions":
      return <RecognitionCards items={props.items} />;
    default:
      return <DefaultCards group={props.group} items={props.items} list={props.list} />;
  }
}
