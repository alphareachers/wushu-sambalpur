import { useState } from "react";
import type { WushuOriginItem } from "../../../../types";

type Props = {
  items: WushuOriginItem[];
  onSelectChapter?: (index: number) => void;
};

export function WushuChronicle({ items, onSelectChapter }: Props) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  function selectEra(id: string) {
    setActiveId(id);
    const target = document.getElementById(`chronicle-${id}`);
    target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  return (
    <div className="wushu-chronicle">
      <div className="chronicle-ribbon" aria-label="Wushu historical eras">
        {items.map((item, idx) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isActive}
              className={`chronicle-step${isActive ? " is-active" : ""}`}
              onClick={() => selectEra(item.id)}
            >
              <span className="chronicle-step-num">{String(idx + 1).padStart(2, "0")}</span>
              <strong>{item.yearBadge}</strong>
              <small>{item.location}</small>
            </button>
          );
        })}
      </div>

      <ol className="chronicle-spine">
        {items.map((item, idx) => {
          const isEven = idx % 2 === 1;
          const isActive = item.id === activeId;
          const indexLabel = String(idx + 1).padStart(2, "0");

          return (
            <li
              id={`chronicle-${item.id}`}
              key={item.id}
              className={`chronicle-row ${isEven ? "is-right" : "is-left"}${isActive ? " is-active" : ""}`}
            >
              <div className="chronicle-wing chronicle-crest">
                <span className="chronicle-era-pill">{item.era}</span>
                <div className="chronicle-year-display">{item.yearBadge}</div>
                <p className="chronicle-location">{item.location}</p>
                <span className="chronicle-seal">{item.milestoneNote}</span>
              </div>

              <div className="chronicle-axis" aria-hidden="true">
                <div className="chronicle-diamond">
                  <span>{indexLabel}</span>
                </div>
              </div>

              <div className="chronicle-wing chronicle-body-wrap">
                <button
                  type="button"
                  className="glass-card chronicle-card chronicle-card-btn"
                  onClick={() => {
                    setActiveId(item.id);
                    onSelectChapter?.(idx);
                  }}
                >
                  <div className="chronicle-card-head">
                    <span className="chronicle-chapter">{item.chapterLabel}</span>
                    <span className="chronicle-inline-year">{item.era}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                  <span className="wushu-read-cue">Read chapter details →</span>
                  <div className="chronicle-card-foot">
                    <span>{item.location}</span>
                    <strong>{item.milestoneNote}</strong>
                  </div>
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
