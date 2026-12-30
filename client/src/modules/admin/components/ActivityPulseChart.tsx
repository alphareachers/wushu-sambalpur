import { useState } from "react";
import type { ActivityTrendPoint } from "../../../types";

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
