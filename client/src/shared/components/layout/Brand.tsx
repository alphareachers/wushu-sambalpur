import { Link } from "react-router-dom";
import { getImageUrl } from "../../../services/mediaService";
import { getSiteContact } from "../../../services/siteContentService";
import { useAsyncData } from "../../hooks/useAsyncData";
import { routePath } from "../../utils/routing";

export function Brand() {
  const { data: contact } = useAsyncData(getSiteContact);

  return (
    <Link className="brand" to={routePath("home")}>
      <img
        className="brand-logo"
        src={getImageUrl("brand/logo.webp")}
        alt={contact?.brandLogoAlt ?? ""}
        width="68"
        height="68"
      />
      <span>
        <strong>{contact?.brandName ?? ""}</strong>
        <small>{contact?.brandSubtitle ?? ""}</small>
      </span>
    </Link>
  );
}
