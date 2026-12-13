import { env } from "../../../config/env";
import { href } from "../../utils/routing";

export function Brand() {
  return (
    <a className="brand" href={href("home")}>
      <img
        className="brand-logo"
        src={`${env.baseUrl}wushu-sambalpur-logo.jpg`}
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
