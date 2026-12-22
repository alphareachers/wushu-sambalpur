import { useEffect, type RefObject } from "react";

const REVEAL_SELECTOR = [
  "section.home-block",
  "section.home-portal",
  "section.scenic-band",
  ".news-row-card",
  ".event-card",
  ".gallery-card",
  ".dojo-card",
  ".recognition-card",
  ".testimonial-card",
  ".editorial-card",
  ".tier-card",
  ".type-card",
  ".story-grid > *",
  ".pathway-grid > *",
  ".values-grid > *",
  ".milestone-row",
  ".chronicle-row",
  ".accordion",
].join(", ");

/**
 * Observes visitor sections and cards inside `<main>` to trigger smooth scroll-reveal
 * entrances as content enters the viewport, while keeping reduced-motion instant.
 */
export function useScrollReveal(containerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observed = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-reveal", "visible");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" },
    );

    function registerTargets() {
      if (!root) return;
      if (root.querySelector(".admin-portal-frame")) return;
      const nodes = root.querySelectorAll(REVEAL_SELECTOR);
      const viewportLimit = window.innerHeight * 0.96;
      nodes.forEach((node, index) => {
        if (observed.has(node)) return;
        observed.add(node);
        const rect = node.getBoundingClientRect();
        if (rect.top <= viewportLimit) {
          node.setAttribute("data-reveal", "visible");
          return;
        }
        (node as HTMLElement).style.setProperty("--reveal-delay", `${(index % 6) * 55}ms`);
        node.setAttribute("data-reveal", "pending");
        io.observe(node);
      });
    }

    registerTargets();
    const mo = new MutationObserver(registerTargets);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [containerRef]);
}
