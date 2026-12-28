import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { WushuDetailFact, WushuDisciplineItem, WushuOriginItem } from "../../../../types";

export type WushuDrawerSelection =
  | { kind: "origin"; items: readonly WushuOriginItem[]; index: number }
  | { kind: "discipline"; items: readonly WushuDisciplineItem[]; index: number };

type DrawerContent = {
  eyebrow: string;
  metaLine: string;
  title: string;
  lead: string;
  extendedDescription: string;
  highlights: readonly string[];
  facts: readonly WushuDetailFact[];
  imageSrc?: string;
  positionLabel: string;
};

function resolveDrawerContent(selection: WushuDrawerSelection): DrawerContent {
  if (selection.kind === "origin") {
    const item = selection.items[selection.index];
    return {
      eyebrow: item.chapterLabel,
      metaLine: `${item.era} · ${item.location}`,
      title: item.title,
      lead: item.body,
      extendedDescription: item.extendedDescription,
      highlights: item.highlights,
      facts: item.facts,
      positionLabel: `Chapter ${selection.index + 1} of ${selection.items.length}`,
    };
  }
  const item = selection.items[selection.index];
  return {
    eyebrow: `Discipline ${item.number}`,
    metaLine: item.tag,
    title: item.title,
    lead: item.body,
    extendedDescription: item.extendedDescription,
    highlights: item.highlights,
    facts: item.facts,
    imageSrc: item.image.src,
    positionLabel: `Discipline ${selection.index + 1} of ${selection.items.length}`,
  };
}

export function WushuDetailDrawer({
  selection,
  onClose,
  onNavigate,
}: {
  selection: WushuDrawerSelection | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}) {
  useEffect(() => {
    if (!selection) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const total = selection.items.length;
    const currentIndex = selection.index;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        onNavigate(currentIndex - 1);
      } else if (e.key === "ArrowRight" && currentIndex < total - 1) {
        onNavigate(currentIndex + 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selection, onClose, onNavigate]);

  if (!selection) return null;

  const content = resolveDrawerContent(selection);
  const hasPrev = selection.index > 0;
  const hasNext = selection.index < selection.items.length - 1;

  const drawerNode = (
    <div
      className="wushu-drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <dialog className="wushu-drawer" open aria-labelledby="wushu-drawer-title">
        <header className="wushu-drawer-topbar">
          <div>
            <span className="wushu-drawer-eyebrow">{content.eyebrow}</span>
            <p className="wushu-drawer-meta">{content.metaLine}</p>
          </div>
          <button
            type="button"
            className="wushu-drawer-close"
            onClick={onClose}
            aria-label="Close details panel"
          >
            ×
          </button>
        </header>

        <div className="wushu-drawer-scroll">
          {content.imageSrc && (
            <div className="wushu-drawer-hero">
              <img src={content.imageSrc} alt="" decoding="async" />
            </div>
          )}

          <div className="wushu-drawer-article">
            <h2 id="wushu-drawer-title">{content.title}</h2>
            <p className="wushu-drawer-lead">{content.lead}</p>

            <section className="wushu-drawer-section">
              <h3>In Depth</h3>
              <p>{content.extendedDescription}</p>
            </section>

            <section className="wushu-drawer-section">
              <h3>Key Highlights</h3>
              <ul className="wushu-drawer-list">
                {content.highlights.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>

            <section className="wushu-drawer-section">
              <h3>Quick Reference</h3>
              <dl className="wushu-drawer-ledger">
                {content.facts.map((fact) => (
                  <div className="wushu-drawer-ledger-row" key={fact.label}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </div>

        <footer className="wushu-drawer-footer">
          <span className="wushu-drawer-counter">{content.positionLabel}</span>
          <div className="wushu-drawer-nav">
            <button
              type="button"
              className="btn outline btn-sm"
              disabled={!hasPrev}
              onClick={() => onNavigate(selection.index - 1)}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn primary btn-sm"
              disabled={!hasNext}
              onClick={() => onNavigate(selection.index + 1)}
            >
              Next →
            </button>
          </div>
        </footer>
      </dialog>
    </div>
  );

  return createPortal(drawerNode, document.body);
}
