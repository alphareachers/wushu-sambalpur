import { useEffect } from "react";
import type { RefObject } from "react";
import { navLinks, pageTitles } from "../../constants/navigation";
import { href } from "../../utils/routing";
import { Icon } from "../ui/Icon";
import { Brand } from "./Brand";

type SiteHeaderProps = {
  headerRef: RefObject<HTMLElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
  hamburgerRef: RefObject<HTMLButtonElement | null>;
  route: string;
  page: string;
  dark: boolean;
  menu: boolean;
  dropdown: string;
  shareStatus: string;
  onToggleDark: () => void;
  onShare: () => void;
  onToggleMenu: () => void;
  onSetMenu: (open: boolean) => void;
  onSetDropdown: (key: string) => void;
};

export function SiteHeader({
  headerRef,
  triggerRef,
  hamburgerRef,
  route,
  page,
  dark,
  menu,
  dropdown,
  shareStatus,
  onToggleDark,
  onShare,
  onToggleMenu,
  onSetMenu,
  onSetDropdown,
}: SiteHeaderProps) {
  useEffect(() => {
    if (!dropdown && !menu) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (dropdown) {
        onSetDropdown("");
        triggerRef.current?.focus();
      } else if (menu) {
        onSetMenu(false);
        hamburgerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dropdown, menu, onSetDropdown, onSetMenu, triggerRef, hamburgerRef]);

  return (
    <>
      <header ref={headerRef}>
        <div className="wrap header-inner">
          <Brand />
          <nav id="main-nav" aria-label="Main navigation" className={menu ? "open" : ""}>
            {navLinks.map(([key, ...children]) =>
              children.length ? (
                <div className="nav-group" key={key}>
                  <button
                    className="nav-trigger"
                    aria-expanded={dropdown === key}
                    aria-controls={`dropdown-${key}`}
                    onClick={(e) => {
                      triggerRef.current = e.currentTarget;
                      onSetDropdown(dropdown === key ? "" : key);
                    }}
                  >
                    {pageTitles[key] || key}
                    <Icon kind="more" />
                  </button>
                  <div id={`dropdown-${key}`} className="dropdown" hidden={dropdown !== key}>
                    {children.map((child) => {
                      const [label, path] = child.split("|");
                      return (
                        <a
                          key={path}
                          href={href(path)}
                          onClick={() => {
                            onSetDropdown("");
                            onSetMenu(false);
                          }}
                          aria-current={route === path ? "page" : undefined}
                        >
                          {label}
                        </a>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <a
                  key={key}
                  href={href(key)}
                  aria-current={page === key ? "page" : undefined}
                  onClick={() => {
                    onSetDropdown("");
                    onSetMenu(false);
                  }}
                >
                  {pageTitles[key]}
                </a>
              ),
            )}
          </nav>
          <div className="header-actions">
            <button
              className="icon"
              aria-label="Dark mode"
              aria-pressed={dark}
              onClick={onToggleDark}
            >
              <Icon kind={dark ? "sun" : "moon"} />
            </button>
            <button className="icon" aria-label="Share website" onClick={onShare}>
              <Icon kind="share" />
            </button>
            <button
              ref={hamburgerRef}
              className="icon menu-button"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              aria-controls="main-nav"
              aria-expanded={menu}
              onClick={onToggleMenu}
            >
              <Icon kind="menu" />
            </button>
          </div>
        </div>
      </header>

      <output className={shareStatus ? "block wrap py-3 break-all" : "sr-only"}>
        {shareStatus}
      </output>
    </>
  );
}
