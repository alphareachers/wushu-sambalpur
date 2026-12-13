import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { routePath } from "../../utils/routing";

export function ActionLink({
  to,
  children,
  secondary = false,
}: {
  to: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link className={`btn ${secondary ? "outline" : "primary"}`} to={routePath(to)}>
      {children}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
