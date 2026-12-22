import { useEffect, useState } from "react";

const SHOW_AFTER_SCROLL_PX = 360;

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf = 0;
    const syncVisibility = () => {
      raf = 0;
      setVisible(window.scrollY > SHOW_AFTER_SCROLL_PX);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(syncVisibility);
    };
    syncVisibility();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function scrollToTop() {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <button
      type="button"
      className={`back-to-top-btn${visible ? " is-visible" : ""}`}
      aria-label="Back to top"
      title="Back to top"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      onClick={scrollToTop}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
      <span>Top</span>
    </button>
  );
}
