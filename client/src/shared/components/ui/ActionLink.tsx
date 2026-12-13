import type { ReactNode } from "react";
import { href } from "../../utils/routing";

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
    <a className={`btn ${secondary ? "outline" : "primary"}`} href={href(to)}>
      {children}
      <span aria-hidden="true">→</span>
    </a>
  );
}
