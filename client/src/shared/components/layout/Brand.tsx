import { Link } from "react-router-dom";
import { getImageUrl } from "../../../services/mediaService";
import { routePath } from "../../utils/routing";

export function Brand() {
  return (
    <Link className="brand" to={routePath("home")}>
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
    </Link>
  );
}
