import { contentService } from "../../../services/contentService";
import { Cards } from "../../../shared/components/cards/Cards";

export function RecognitionsPage() {
  const items = contentService.getListings("recognitions");
  return <Cards group="recognitions" items={items} />;
}
