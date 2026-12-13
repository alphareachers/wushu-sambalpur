import { contentService } from "../../../services/contentService";
import { Cards } from "../../../shared/components/cards/Cards";

export function NewsPage() {
  const items = contentService.getListings("news");
  return <Cards group="news" items={items} />;
}
