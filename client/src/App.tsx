import { useEffect, useRef, useState } from "react";
import { AboutPage } from "./modules/public/pages/AboutPage";
import { AboutWushuPage } from "./modules/public/pages/AboutWushuPage";
import { AchievementsPage } from "./modules/public/pages/AchievementsPage";
import { ContactPage } from "./modules/public/pages/ContactPage";
import { DetailPage } from "./modules/public/pages/DetailPage";
import { DojosPage } from "./modules/public/pages/DojosPage";
import { EventsPage } from "./modules/public/pages/EventsPage";
import { FaqsPage } from "./modules/public/pages/FaqsPage";
import { GalleryPage } from "./modules/public/pages/GalleryPage";
import { HomePage } from "./modules/public/pages/HomePage";
import { MembersPage } from "./modules/public/pages/MembersPage";
import { NewsPage } from "./modules/public/pages/NewsPage";
import { RecognitionsPage } from "./modules/public/pages/RecognitionsPage";
import { TestimonialsPage } from "./modules/public/pages/TestimonialsPage";
import { getPageMedia } from "./services/mediaService";
import { getEntryById } from "./services/siteContentService";
import { SiteFooter } from "./shared/components/layout/SiteFooter";
import { SiteHeader } from "./shared/components/layout/SiteHeader";
import { TopTicker } from "./shared/components/layout/TopTicker";
import { AsyncStatus } from "./shared/components/ui/AsyncStatus";
import { ErrorBoundary } from "./shared/components/ui/ErrorBoundary";
import { SectionBackdrop } from "./shared/components/ui/SectionBackdrop";
import { pageTitles, siteName } from "./shared/constants/navigation";
import { useAsyncData } from "./shared/hooks/useAsyncData";
import { getHashRoute } from "./shared/utils/routing";
import type { MedalTier } from "./types";

export default function App() {
  const [route, setRoute] = useState(getHashRoute);
  const [dark, setDark] = useState(true);
  const [menu, setMenu] = useState(false);
  const [dropdown, setDropdown] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [list, setList] = useState(false);
  const [selectedTier, setSelectedTier] = useState<MedalTier | null>(null);
  const getRoutePage = useRef(getHashRoute().split("/")[0]);
  const main = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const hamburger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  const [base, view, childType, childId] = route.split("/");
  const page = Object.prototype.hasOwnProperty.call(pageTitles, base) ? base : "home";
  const isListTab =
    (page === "events" && (view === "upcoming" || view === "past")) ||
    (page === "gallery" && (view === "photos" || view === "videos" || view === "albums"));
  const needsEntryLookup = !!view && !isListTab;

  const entryState = useAsyncData(
    () => (needsEntryLookup ? getEntryById(page, view) : Promise.resolve(undefined)),
    [page, view, needsEntryLookup],
  );
  const pageMediaState = useAsyncData(() => getPageMedia(page), [page]);

  const parent = entryState.data;
  const subEvent = page === "events" && childType === "sub";
  const parentSubEvents = parent && "subEvents" in parent ? parent.subEvents : undefined;
  const entry = subEvent ? parentSubEvents?.find((item) => item.id === childId) : parent;
  const detail = !!entry;
  const title = entry?.title || pageTitles[page];

  useEffect(() => {
    function change() {
      const next = getHashRoute();
      if (next.split("/")[0] !== getRoutePage.current) {
        setSearch("");
        setCategory("");
        setSelectedTier(null);
        getRoutePage.current = next.split("/")[0];
      }
      setRoute(next);
      setMenu(false);
      setDropdown("");
      setShareStatus("");
      window.scrollTo({ top: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !header.current?.contains(e.target)) {
        setDropdown("");
        setMenu(false);
      }
    }
    window.addEventListener("hashchange", change);
    document.addEventListener("pointerdown", outside);
    return () => {
      window.removeEventListener("hashchange", change);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  useEffect(() => {
    document.title = page === "home" ? siteName : `${title} | ${siteName}`;
  }, [page, title]);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url: location.href });
        return;
      }
      await navigator.clipboard.writeText(location.href);
      setShareStatus("Page link copied.");
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        setShareStatus(`Share this link: ${location.href}`);
    }
  }

  const meta = pageMediaState.data ?? { banner: "", backdrop: "", subtitle: "" };
  const clearFilters = () => {
    setSearch("");
    setCategory("");
  };

  function renderInnerPage() {
    if (needsEntryLookup && (entryState.loading || entryState.error)) {
      return (
        <AsyncStatus
          loading={entryState.loading}
          error={entryState.error}
          onRetry={entryState.retry}
        />
      );
    }
    if (detail)
      return (
        <DetailPage route={route} page={page} entry={entry} subEvent={subEvent} parent={parent} />
      );
    if (page === "news") return <NewsPage />;
    if (page === "events") {
      return (
        <EventsPage
          view={view}
          search={search}
          category={category}
          list={list}
          onSearchChange={setSearch}
          onCategoryChange={setCategory}
          onListChange={setList}
          onClearFilters={clearFilters}
        />
      );
    }
    if (page === "gallery") {
      return (
        <GalleryPage
          view={view}
          search={search}
          category={category}
          onSearchChange={setSearch}
          onCategoryChange={setCategory}
          onClearFilters={clearFilters}
        />
      );
    }
    if (page === "achievements") {
      return <AchievementsPage selectedTier={selectedTier} onSelectTier={setSelectedTier} />;
    }
    if (page === "dojos") {
      return (
        <DojosPage
          search={search}
          category={category}
          onSearchChange={setSearch}
          onCategoryChange={setCategory}
          onClearFilters={clearFilters}
        />
      );
    }
    if (page === "members") return <MembersPage />;
    if (page === "recognitions") return <RecognitionsPage />;
    if (page === "testimonials") return <TestimonialsPage />;
    if (page === "faqs") return <FaqsPage />;
    if (page === "contact") return <ContactPage />;
    return <HomePage />;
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

      <TopTicker />

      <SiteHeader
        headerRef={header}
        triggerRef={trigger}
        hamburgerRef={hamburger}
        route={route}
        page={page}
        dark={dark}
        menu={menu}
        dropdown={dropdown}
        shareStatus={shareStatus}
        onToggleDark={() => setDark(!dark)}
        onShare={share}
        onToggleMenu={() => {
          setMenu(!menu);
          setDropdown("");
        }}
        onSetMenu={setMenu}
        onSetDropdown={setDropdown}
      />

      <main ref={main} id="main-content" tabIndex={-1}>
        <ErrorBoundary>
          {page === "home" ? (
            <HomePage />
          ) : page === "about" || page === "wushu" ? (
            <section className="story-wrapper">
              {page === "about" ? <AboutPage /> : <AboutWushuPage />}
            </section>
          ) : (
            <section className="inner-content backdrop-section">
              <SectionBackdrop src={meta.banner} />
              <div className="page-banner image-banner">
                <div className="wrap">
                  <div className="banner-glass">
                    <h1>{title}</h1>
                    {!detail && <p className="banner-subtitle">{meta.subtitle}</p>}
                  </div>
                </div>
              </div>
              <div className="wrap">{renderInnerPage()}</div>
            </section>
          )}
        </ErrorBoundary>
      </main>

      <SiteFooter />
    </div>
  );
}
