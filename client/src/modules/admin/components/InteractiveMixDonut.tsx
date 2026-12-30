import { useState } from "react";
import type { EnquiryStatsSummary, MedalStatsSummary, SectionCountSummary } from "../../../types";

interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
}

export function InteractiveMixDonut({
  contentCounts,
  enquiryStats,
  medalStats,
}: {
  contentCounts: Record<string, SectionCountSummary>;
  enquiryStats?: EnquiryStatsSummary | null;
  medalStats?: MedalStatsSummary | null;
}) {
  const availableModes: ("content" | "medals" | "enquiries")[] = ["content"];
  if (medalStats && medalStats.total > 0) availableModes.push("medals");
  if (enquiryStats && enquiryStats.total > 0) availableModes.push("enquiries");

  const [mode, setMode] = useState<"content" | "medals" | "enquiries">("content");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeMode = availableModes.includes(mode) ? mode : "content";

  let slices: DonutSlice[] = [];
  if (activeMode === "enquiries" && enquiryStats) {
    slices = [
      { id: "new", label: "New", value: enquiryStats.newCount, color: "var(--dash-pink)" },
      {
        id: "review",
        label: "In Review",
        value: enquiryStats.inReviewCount,
        color: "var(--dash-gold)",
      },
      {
        id: "resolved",
        label: "Resolved",
        value: enquiryStats.resolvedCount,
        color: "var(--dash-emerald)",
      },
    ];
  } else if (activeMode === "medals" && medalStats) {
    slices = [
      { id: "gold", label: "Gold", value: medalStats.gold, color: "#f5b82e" },
      { id: "silver", label: "Silver", value: medalStats.silver, color: "#9fb3c8" },
      { id: "bronze", label: "Bronze", value: medalStats.bronze, color: "#d47d43" },
    ];
  } else {
    slices = [
      {
        id: "editorial",
        label: "News & Events",
        value: (contentCounts.news?.published ?? 0) + (contentCounts.events?.published ?? 0),
        color: "var(--dash-pink)",
      },
      {
        id: "media",
        label: "Gallery",
        value: contentCounts.gallery?.published ?? 0,
        color: "var(--dash-cyan)",
      },
      {
        id: "org",
        label: "Dojos & Members",
        value: (contentCounts.dojos?.published ?? 0) + (contentCounts.members?.published ?? 0),
        color: "var(--dash-gold)",
      },
      {
        id: "community",
        label: "Community",
        value:
          (contentCounts.recognitions?.published ?? 0) +
          (contentCounts.testimonials?.published ?? 0) +
          (contentCounts.faqs?.published ?? 0),
        color: "var(--dash-emerald)",
      },
    ];
  }

  const nonZero = slices.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const arcSegments = nonZero.reduce<{ slice: DonutSlice; len: number; offset: number }[]>(
    (acc, slice) => {
      const priorLength = acc.reduce((s, item) => s + item.len, 0);
      const len = total > 0 ? (slice.value / total) * circumference : 0;
      return [...acc, { slice, len, offset: -priorLength }];
    },
    [],
  );

  const focused = nonZero.find((s) => s.id === hoveredId);

  return (
    <article className="glass-panel dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <span className="dash-chart-kicker">Interactive Ratio</span>
          <h4>Association Mix</h4>
        </div>
        {availableModes.length > 1 && (
          <div className="dash-mode-pills">
            {availableModes.map((m) => (
              <button
                key={m}
                type="button"
                className={`dash-mode-pill${activeMode === m ? " is-active" : ""}`}
                onClick={() => {
                  setHoveredId(null);
                  setMode(m);
                }}
              >
                {m === "content" ? "Content" : m === "medals" ? "Medals" : "Enquiries"}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="dash-donut-layout">
        <div className="dash-donut-ring-wrap">
          <svg
            className="dash-donut-svg"
            viewBox="0 0 132 132"
            aria-label="Distribution donut chart"
          >
            <circle cx="66" cy="66" r={radius} className="dash-donut-track" />
            {arcSegments.map(({ slice, len, offset }) => (
              <circle
                key={slice.id}
                cx="66"
                cy="66"
                r={radius}
                stroke={slice.color}
                strokeDasharray={`${len} ${circumference}`}
                strokeDashoffset={offset}
                className={`dash-donut-arc${hoveredId === slice.id ? " is-highlighted" : ""}`}
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            ))}
          </svg>
          <div className="dash-donut-center">
            <strong>{focused ? focused.value : total}</strong>
            <span>{focused ? focused.label : "Total"}</span>
          </div>
        </div>

        <ul className="dash-legend-list">
          {slices.map((slice) => {
            const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
            return (
              <li key={slice.id}>
                <button
                  type="button"
                  className={`dash-legend-item${hoveredId === slice.id ? " is-active" : ""}`}
                  onMouseEnter={() => setHoveredId(slice.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(slice.id)}
                  onBlur={() => setHoveredId(null)}
                >
                  <span className="dash-legend-dot" style={{ backgroundColor: slice.color }} />
                  <span className="dash-legend-name">{slice.label}</span>
                  <strong>{slice.value}</strong>
                  <small>{pct}%</small>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
