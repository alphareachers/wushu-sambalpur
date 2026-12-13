import { Link } from "react-router-dom";
import { routePath } from "../../../../shared/utils/routing";

export function RelatedLinks({ label, links }: { label: string; links: [string, string][] }) {
  return (
    <section className="glass-card">
      <h3>{label}</h3>
      {links.length ? (
        links.map(([title, path]) => (
          <Link key={path} className="programme-link" to={routePath(path)}>
            {title} →
          </Link>
        ))
      ) : (
        <p>Nothing linked yet.</p>
      )}
    </section>
  );
}
