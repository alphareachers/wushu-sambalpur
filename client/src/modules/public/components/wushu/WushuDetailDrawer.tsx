import { useCallback, useEffect, useRef, useState } from "react";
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

const EXPAND_SETTLE_MS = 380;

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
  if (!selection) return null;
  return <WushuDrawerSheet selection={selection} onClose={onClose} onNavigate={onNavigate} />;
}

function WushuDrawerSheet({
  selection,
  onClose,
  onNavigate,
}: {
  selection: WushuDrawerSelection;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const expandTimeRef = useRef(0);
  const scrolledDeepRef = useRef(false);
  const touchStartYRef = useRef<number | null>(null);

  const expandSheet = useCallback(() => {
    expandTimeRef.current = Date.now();
    scrolledDeepRef.current = false;
    setIsExpanded(true);
  }, []);

  const collapseSheet = useCallback(() => {
    scrolledDeepRef.current = false;
    setIsExpanded(false);
  }, []);

  const stepTo = useCallback(
    (nextIndex: number) => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
      scrolledDeepRef.current = false;
      onNavigate(nextIndex);
    },
    [onNavigate],
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const total = selection.items.length;
    const currentIndex = selection.index;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        stepTo(currentIndex - 1);
      } else if (e.key === "ArrowRight" && currentIndex < total - 1) {
        stepTo(currentIndex + 1);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selection.items.length, selection.index, onClose, stepTo]);

  const content = resolveDrawerContent(selection);
  const hasPrev = selection.index > 0;
  const hasNext = selection.index < selection.items.length - 1;

  function handleBodyScroll(top: number) {
    if (!isExpanded && top > 18) {
      expandSheet();
      return;
    }
    if (!isExpanded) return;
    if (Date.now() - expandTimeRef.current <= EXPAND_SETTLE_MS) return;
    if (top > 48) {
      scrolledDeepRef.current = true;
    } else if (scrolledDeepRef.current && top <= 2) {
      collapseSheet();
    }
  }

  function handleWheel(deltaY: number) {
    if (!isExpanded && deltaY > 12) {
      expandSheet();
      return;
    }
    const top = scrollRef.current?.scrollTop ?? 0;
    if (
      isExpanded &&
      top <= 2 &&
      deltaY < -12 &&
      Date.now() - expandTimeRef.current > EXPAND_SETTLE_MS
    ) {
      collapseSheet();
    }
  }

  function handleTouchMove(clientY: number) {
    if (touchStartYRef.current === null) return;
    const delta = touchStartYRef.current - clientY;
    if (!isExpanded && delta > 24) {
      touchStartYRef.current = null;
      expandSheet();
      return;
    }
    const top = scrollRef.current?.scrollTop ?? 0;
    if (
      isExpanded &&
      top <= 2 &&
      delta < -28 &&
      Date.now() - expandTimeRef.current > EXPAND_SETTLE_MS
    ) {
      touchStartYRef.current = null;
      collapseSheet();
    }
  }

  const drawerNode = (
    <div
      className="wushu-drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <dialog
        className={`wushu-drawer${isExpanded ? " is-expanded" : ""}`}
        open
        aria-labelledby="wushu-drawer-title"
        onTouchStart={(e) => {
          touchStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(e) => {
          const y = e.touches[0]?.clientY;
          if (typeof y === "number") handleTouchMove(y);
        }}
        onTouchEnd={() => {
          touchStartYRef.current = null;
        }}
      >
        <button
          type="button"
          className="wushu-sheet-grip-btn"
          onClick={() => (isExpanded ? collapseSheet() : expandSheet())}
          aria-label={isExpanded ? "Collapse sheet view" : "Expand to full page"}
        >
          <span className="wushu-sheet-grip" aria-hidden="true" />
        </button>

        <header className="wushu-drawer-topbar">
          <div className="wushu-drawer-topbar-inner">
            <div>
              <span className="wushu-drawer-eyebrow">{content.eyebrow}</span>
              <p className="wushu-drawer-meta">{content.metaLine}</p>
            </div>
            <div className="wushu-drawer-head-actions">
              <button
                type="button"
                className="btn outline btn-sm wushu-sheet-size-btn"
                onClick={() => (isExpanded ? collapseSheet() : expandSheet())}
              >
                {isExpanded ? "Collapse ⤡" : "Full Page ⤢"}
              </button>
              <button
                type="button"
                className="wushu-drawer-close"
                onClick={onClose}
                aria-label="Close details panel"
              >
                ×
              </button>
            </div>
          </div>
        </header>

        <div
          ref={scrollRef}
          className="wushu-drawer-scroll"
          onScroll={(e) => handleBodyScroll(e.currentTarget.scrollTop)}
          onWheel={(e) => handleWheel(e.deltaY)}
        >
          <div className="wushu-drawer-inner">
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
        </div>

        <footer className="wushu-drawer-footer">
          <div className="wushu-drawer-footer-inner">
            <span className="wushu-drawer-counter">
              {content.positionLabel} ·{" "}
              {isExpanded ? "Scroll up to collapse" : "Scroll down for full page"}
            </span>
            <div className="wushu-drawer-nav">
              <button
                type="button"
                className="btn outline btn-sm"
                disabled={!hasPrev}
                onClick={() => stepTo(selection.index - 1)}
              >
                ← Previous
              </button>
              <button
                type="button"
                className="btn primary btn-sm"
                disabled={!hasNext}
                onClick={() => stepTo(selection.index + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        </footer>
      </dialog>
    </div>
  );

  if (typeof document === "undefined") return drawerNode;
  const portalRoot = document.querySelector(".site") ?? document.body;
  return createPortal(drawerNode, portalRoot);
}
