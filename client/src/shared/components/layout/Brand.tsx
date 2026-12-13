import { getImageUrl } from "../../../services/mediaService";
import { href } from "../../utils/routing";

export function Brand() {
  return (
    <a className="brand" href={href("home")}>
      <img
        className="brand-logo"
        src={getImageUrl("brand/logo.webp")}
        alt="Sambalpur Wushu District Association crest"
        width="68"
        height="68"
      />
      <span>
        <strong>SAMBALPUR WUSHU</strong>
        <small>DISTRICT ASSOCIATION</small>
      </span>
    </a>
  );
}
