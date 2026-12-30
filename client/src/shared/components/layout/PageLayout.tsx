import { Suspense, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useParams } from "react-router-dom";
import { SponsorsSection } from "../../../modules/public/components/sponsors/SponsorsSection";
import { getPageMedia } from "../../../services/mediaService";
import { getEntryById } from "../../../services/siteContentService";
import { pageTitles, siteName } from "../../constants/navigation";
import type { ContentArea } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import { notify } from "../../notifications/notify";
import { pageKeyFromPathname } from "../../utils/routing";
import { AsyncStatus } from "../ui/AsyncStatus";
import { ErrorBoundary } from "../ui/ErrorBoundary";
import { NotificationViewport } from "../ui/NotificationViewport";
import { SectionBackdrop } from "../ui/SectionBackdrop";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TopTicker } from "./TopTicker";

const THEME_STORAGE_KEY = "wushu-sambalpur-theme";
const CONTENT_AREAS = new Set<ContentArea>([
  "news",
  "events",
  "gallery",
  "achievements",
  "dojos",
  "members",
  "recognitions",
]);

function getInitialDarkMode(): boolean {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark") return true;
    if (saved === "light") return false;
  } catch {
    // Ignore storage access errors in restricted privacy contexts
  }
  try {
    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? true;
  } catch {
    return true;
  }
}

export function PageLayout() {
  const { pathname, hash } = useLocation();
  const { id, subId } = useParams();
  const [dark, setDark] = useState(getInitialDarkMode);
  const [menuState, setMenuState] = useState({ open: false, path: pathname });
  const [dropdownState, setDropdownState] = useState({ key: "", path: pathname });
  const [shareState, setShareState] = useState({ message: "", path: pathname });
  const previousPath = useRef(pathname);

  const menu = menuState.open && menuState.path === pathname;
  const dropdown = dropdownState.path === pathname ? dropdownState.key : "";
  const shareStatus = shareState.path === pathname ? shareState.message : "";

  const setMenu = (open: boolean) => setMenuState({ open, path: pathname });
  const setDropdown = (key: string) => setDropdownState({ key, path: pathname });
  const setShareStatus = (message: string) => setShareState({ message, path: pathname });

  const main = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const hamburger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useScrollReveal(main);

  const rawKey = pageKeyFromPathname(pathname);
  const isKnownPage = Object.prototype.hasOwnProperty.call(pageTitles, rawKey);
  const page = isKnownPage ? rawKey : "not-found";
  const detailArea = CONTENT_AREAS.has(page as ContentArea) ? (page as ContentArea) : undefined;

  const entryState = useAsyncData(
    () => (id && detailArea ? getEntryById(detailArea, id) : Promise.resolve(undefined)),
    [detailArea, id],
    { keepPrevious: true },
  );
  const pageMediaState = useAsyncData(
    () => getPageMedia(isKnownPage ? page : "about"),
    [page, isKnownPage],
    { keepPrevious: true },
  );

  const parent = entryState.data;
  const subEvents = parent && "subEvents" in parent ? parent.subEvents : undefined;
  const activeEntry = subId ? subEvents?.find((item) => item.id === subId) : parent;
  const isDetail = !!id;
  const heading = activeEntry?.title || (isKnownPage ? pageTitles[page] : "Page Not Found");

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
  }, [pathname, hash]);

  useEffect(() => {
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !header.current?.contains(e.target)) {
        setDropdownState({ key: "", path: "" });
        setMenuState({ open: false, path: "" });
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  useEffect(() => {
    document.title = page === "home" ? siteName : `${heading} | ${siteName}`;
  }, [page, heading]);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url: location.href });
        notify.success("Page shared successfully.");
        return;
      }
      await navigator.clipboard.writeText(location.href);
      setShareStatus("Page link copied.");
      notify.success("Page link copied to clipboard.");
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) {
        setShareStatus(`Share this link: ${location.href}`);
        notify.info(`Share this link: ${location.href}`);
      }
    }
  }

  const meta = pageMediaState.data ?? { banner: "", backdrop: "", subtitle: "" };
  const isAdminWorkspace = page === "admin";

  function toggleDarkMode() {
    const next = !dark;
    setDark(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Ignore storage access errors in restricted privacy contexts
    }
  }

  return (
    <div className={`site ${dark ? "dark-site" : ""}`}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
          main.current?.scrollIntoView();
        }}
      >
        Skip to content
      </a>

      {!isAdminWorkspace && <TopTicker />}

      {!isAdminWorkspace && (
        <SiteHeader
          headerRef={header}
          triggerRef={trigger}
          hamburgerRef={hamburger}
          route={pathname}
          page={page}
          dark={dark}
          menu={menu}
          dropdown={dropdown}
          shareStatus={shareStatus}
          onToggleDark={toggleDarkMode}
          onShare={share}
          onToggleMenu={() => {
            setMenu(!menu);
            setDropdown("");
          }}
          onSetMenu={setMenu}
          onSetDropdown={setDropdown}
        />
      )}

      <main ref={main} id="main-content" tabIndex={-1}>
        {!isAdminWorkspace && <SponsorsSection page={page} />}
        <ErrorBoundary>
          {isAdminWorkspace ? (
            <section className="inner-content backdrop-section admin-portal-frame">
              <SectionBackdrop src={meta.banner} lightSrc={meta.lightBanner} />
              <div className="wrap">
                <Suspense
                  fallback={<AsyncStatus loading error={null} label="Loading workspace..." />}
                >
                  <Outlet context={{ dark, onToggleDark: toggleDarkMode }} />
                </Suspense>
              </div>
            </section>
          ) : page === "home" ? (
            <Suspense fallback={<AsyncStatus loading error={null} label="Loading page..." />}>
              <Outlet />
            </Suspense>
          ) : page === "about" || page === "wushu" ? (
            <section className="story-wrapper">
              <Suspense fallback={<AsyncStatus loading error={null} label="Loading page..." />}>
                <Outlet />
              </Suspense>
            </section>
          ) : (
            <section className="inner-content backdrop-section">
              <SectionBackdrop src={meta.banner} lightSrc={meta.lightBanner} />
              <div className="page-banner image-banner">
                <div className="wrap">
                  <div className="banner-glass">
                    <h1>{heading}</h1>
                    {!isDetail && isKnownPage && meta.subtitle && (
                      <p className="banner-subtitle">{meta.subtitle}</p>
                    )}
                  </div>
                </div>
              </div>
              <div className="wrap">
                <Suspense
                  fallback={<AsyncStatus loading error={null} label="Loading content..." />}
                >
                  <Outlet />
                </Suspense>
              </div>
            </section>
          )}
        </ErrorBoundary>
      </main>

      {!isAdminWorkspace && <SiteFooter />}
      <NotificationViewport />
    </div>
  );
}
