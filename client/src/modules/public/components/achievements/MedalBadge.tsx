export function MedalBadge({ medal }: { medal: "Gold" | "Silver" | "Bronze" }) {
  const tone = medal.toLowerCase();
  return (
    <span className={`medal-pill ${tone}`}>
      <span className="medal-dot" aria-hidden="true" />
      {medal}
    </span>
  );
}
