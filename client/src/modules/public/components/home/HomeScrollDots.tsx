import { useEffect, useState } from "react";
import { homeSections } from "../../../../shared/constants/navigation";

export function HomeScrollDots() {
  const [sections, setSections] = useState(homeSections);
  const [activeId, setActiveId] = useState(homeSections[0].id);

  useEffect(() => {
    let raf = 0;
    const updateActive = () => {
      raf = 0;
      const mounted = homeSections.filter((sec) => document.getElementById(sec.id));
      const list = mounted.length ? mounted : homeSections;
      setSections(list);
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollBottom >= docHeight - 60) {
        setActiveId(list[list.length - 1].id);
        return;
      }
      const triggerY = window.innerHeight * 0.36;
      let current = list[0].id;
      for (const sec of list) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= triggerY) {
          current = sec.id;
        }
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive);
    };
    raf = window.requestAnimationFrame(updateActive);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <nav className="scroll-dots" aria-label="Home sections">
      {sections.map((sec) => {
        const active = activeId === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            className={`scroll-dot-btn ${active ? "active" : ""}`}
            aria-label={`Jump to ${sec.label}`}
            aria-current={active ? "true" : undefined}
            onClick={() =>
              document
                .getElementById(sec.id)
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            <span className="scroll-dot-label">{sec.label}</span>
            <span className="scroll-dot-pip" aria-hidden="true" />
          </button>
        );
      })}
    </nav>
  );
}
