import { useState } from "react";
import type {
  ActivityTrendPoint,
  AdminSectionKey,
  EnquiryStatsSummary,
  MedalStatsSummary,
  SectionCountSummary,
} from "../../../types";

interface ContentChartBar {
  key: AdminSectionKey;
  label: string;
  published: number;
  hidden: number;
  total: number;
  tone: string;
}

interface DonutSlice {
  id: string;
  label: string;
  value: number;
  color: string;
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

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

export function ActivityPulseChart({
  trend,
  totalActionsLabel,
}: {
  trend: ActivityTrendPoint[];
  totalActionsLabel?: string;
}) {
  const [focusIdx, setFocusIdx] = useState<number | null>(null);
  if (!trend.length) return null;

  const width = 320;
  const height = 144;
  const padX = 18;
  const padTop = 18;
  const padBottom = 28;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;
  const maxVal = Math.max(2, ...trend.map((t) => t.count));

  const coords = trend.map((pt, idx) => {
    const x = trend.length > 1 ? padX + (idx / (trend.length - 1)) * plotW : padX + plotW / 2;
    const y = padTop + plotH - (pt.count / maxVal) * plotH;
    return { x, y, ...pt };
  });

  const linePath = buildSmoothPath(coords);
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `${linePath} L ${last.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
  const total7d = trend.reduce((sum, pt) => sum + pt.count, 0);
  const peak = trend.reduce((best, pt) => (pt.count >= best.count ? pt : best), trend[0]);
  const activePoint = focusIdx !== null ? coords[focusIdx] : last;

  return (
    <article className="glass-panel dash-chart-card">
      <div className="dash-chart-head">
        <div>
          <span className="dash-chart-kicker">
            Audit Momentum · {total7d} total (Peak: {peak.label} {peak.count})
          </span>
          <h4>7-Day Activity Wave</h4>
        </div>
        <span className="status-pill is-glow-pill">
          {activePoint
            ? `${activePoint.label}: ${activePoint.count} actions`
            : totalActionsLabel || `${total7d} this week`}
        </span>
      </div>

      <div className="dash-spark-wrap">
        <svg
          className="dash-spark-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`7-day admin activity trend totaling ${total7d} actions`}
        >
          <defs>
            <linearGradient id="dashWaveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--dash-pink)" stopOpacity="0.48" />
              <stop offset="65%" stopColor="var(--dash-cyan)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--dash-cyan)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dashWaveStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--dash-gold)" />
              <stop offset="50%" stopColor="var(--dash-pink)" />
              <stop offset="100%" stopColor="var(--dash-cyan)" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const gy = padTop + plotH * ratio;
            return (
              <line
                key={ratio}
                x1={padX}
                y1={gy}
                x2={width - padX}
                y2={gy}
                className="dash-grid-line"
              />
            );
          })}

          <path d={areaPath} fill="url(#dashWaveFill)" className="dash-wave-area" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#dashWaveStroke)"
            strokeWidth="3.2"
            strokeLinecap="round"
            className="dash-wave-line"
          />

          {coords.map((pt, idx) => {
            const isSelected = focusIdx === idx || (focusIdx === null && idx === coords.length - 1);
            return (
              <g
                key={pt.date}
                className="dash-wave-node"
                onMouseEnter={() => setFocusIdx(idx)}
                onMouseLeave={() => setFocusIdx(null)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 6 : 4}
                  className={isSelected ? "dash-dot-active" : "dash-dot"}
                />
                <text x={pt.x} y={height - 6} textAnchor="middle" className="dash-axis-label">
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </article>
  );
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
