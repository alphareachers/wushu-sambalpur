import { href } from "../../../../shared/utils/routing";

export function RelatedLinks({ label, links }: { label: string; links: [string, string][] }) {
  return (
    <section className="glass-card">
      <h3>{label}</h3>
      {links.length ? (
        links.map(([title, path]) => (
          <a key={path} className="programme-link" href={href(path)}>
            {title} →
          </a>
        ))
      ) : (
        <p>Nothing linked yet.</p>
      )}
    </section>
  );
}
