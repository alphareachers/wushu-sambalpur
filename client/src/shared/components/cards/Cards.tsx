import type { Entry } from "../../../data";
import { contentService } from "../../../services/contentService";
import { Empty } from "../ui/MediaHelpers";
import { DefaultCards } from "./DefaultCards";
import { DojoCards } from "./DojoCards";
import { EventCards } from "./EventCards";
import { GalleryCards } from "./GalleryCards";
import { NewsCards } from "./NewsCards";
import { RecognitionCards } from "./RecognitionCards";

export function Cards({
  group,
  items = contentService.getListings(group),
  list = false,
}: {
  group: string;
  items?: Entry[];
  filtered?: boolean;
  list?: boolean;
}) {
  if (!items.length) return <Empty>No results match this view. Try adjusting your filters.</Empty>;

  if (group === "news") return <NewsCards items={items} />;
  if (group === "events") return <EventCards items={items} list={list} />;
  if (group === "gallery") return <GalleryCards items={items} />;
  if (group === "dojos") return <DojoCards items={items} />;
  if (group === "recognitions") return <RecognitionCards items={items} />;

  return <DefaultCards group={group} items={items} list={list} />;
}
