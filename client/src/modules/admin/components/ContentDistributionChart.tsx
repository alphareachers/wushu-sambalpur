import { useState } from "react";
import type { AdminSectionKey } from "../../../types";

export interface ContentChartBar {
  key: AdminSectionKey;
  label: string;
  published: number;
  hidden: number;
  total: number;
  tone: string;
}

export function ContentDistributionChart({
  bars,
  onSelectSection,
}: {
  bars: ContentChartBar[];
  onSelectSection: (key: AdminSectionKey) => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  if (!bars.length) return null;

  const maxTotal = Math.max(1, ...bars.map((b) => b.total));
  const totalPublished = bars.reduce((sum, b) => sum + b.published, 0);
  const totalRecords = bars.reduce((sum, b) => sum + b.total, 0);
  const overallPct = totalRecords > 0 ? Math.round((totalPublished / totalRecords) * 100) : 100;
  const hovered = bars.find((b) => b.key === hoveredKey);

  return (
    <article className="glass-panel dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <span className="dash-chart-kicker">Content Pulse · Click bar to open</span>
          <h4>Website Sections Breakdown</h4>
        </div>
        <span className="status-pill">
          {hovered
            ? `${hovered.label}: ${hovered.published} live · ${hovered.hidden} hidden`
            : `${totalPublished}/${totalRecords} live (${overallPct}%)`}
        </span>
      </div>

      <div className="dash-bar-chart">
        {bars.map((bar, idx) => {
          const pubPct = Math.round((bar.published / maxTotal) * 100);
          const hidPct = Math.round((bar.hidden / maxTotal) * 100);
          return (
            <button
              key={bar.key}
              type="button"
              className={`dash-bar-row ${bar.tone}${hoveredKey === bar.key ? " is-active" : ""}`}
              style={{ ["--bar-delay" as string]: `${idx * 65}ms` }}
              onMouseEnter={() => setHoveredKey(bar.key)}
              onMouseLeave={() => setHoveredKey(null)}
              onFocus={() => setHoveredKey(bar.key)}
              onBlur={() => setHoveredKey(null)}
              onClick={() => onSelectSection(bar.key)}
            >
              <span className="dash-bar-label">{bar.label}</span>
              <span className="dash-bar-track" aria-hidden="true">
                <span
                  className="dash-bar-fill"
                  style={{ width: `${Math.max(bar.published ? 6 : 0, pubPct)}%` }}
                />
                {bar.hidden > 0 && (
                  <span className="dash-bar-hidden" style={{ width: `${Math.max(4, hidPct)}%` }} />
                )}
              </span>
              <strong className="dash-bar-val">
                {bar.published}/{bar.total}
              </strong>
            </button>
          );
        })}
      </div>
    </article>
  );
}
