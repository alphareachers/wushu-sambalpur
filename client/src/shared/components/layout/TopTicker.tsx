import { useState } from "react";
import { Link } from "react-router-dom";
import { tickerSettings } from "../../../config/siteSettings";
import { getEvents } from "../../../services/eventsService";
import { getNews } from "../../../services/newsService";
import { getHomeContent, getPublicSiteSettings } from "../../../services/siteContentService";
import type { EventItem, NewsItem } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";
import { formatDate, formatDateRange } from "../../utils/dates";
import { selectNoticeEvents, selectNoticeNews } from "../../utils/notices";
import { routePath } from "../../utils/routing";
import { ItemModal } from "../modals/ItemModal";

type ActiveNoticeModal =
  | { group: "news"; item: NewsItem }
  | { group: "events"; item: EventItem }
  | null;

type TickerEntry =
  | { id: string; text: string; group: "news"; news: NewsItem }
  | { id: string; text: string; group: "events"; event: EventItem }
  | { id: string; text: string; to: string };

export function TopTicker() {
  const [activeNotice, setActiveNotice] = useState<ActiveNoticeModal>(null);
  const { data } = useAsyncData(async () => {
    const [newsItems, events, homeData, siteSettings] = await Promise.all([
      getNews(),
      getEvents(),
      getHomeContent(),
      getPublicSiteSettings(),
    ]);
    return { newsItems, events, tickerFallback: homeData.tickerFallback, siteSettings };
  });

  const tickerEnabled = data?.siteSettings.tickerEnabled ?? tickerSettings.enabled;
  const tickerLabel = data?.siteSettings.tickerLabel || tickerSettings.label;
  const selectedNews = selectNoticeNews(data?.newsItems ?? [], tickerSettings.defaultNewsCount);
  const selectedEvents = selectNoticeEvents(data?.events ?? [], tickerSettings.defaultEventsCount);
  const fallback = data?.tickerFallback;

  const tickerEntries: TickerEntry[] = [
    ...selectedEvents.map((event) => {
      const displayDate = formatDateRange(event.startDate, event.endDate);
      const prefix = event.registration ? "Registration Open" : "Event";
      return {
        id: `ticker-event-${event.id}`,
        text: `${prefix}: ${event.title}${displayDate ? ` (${displayDate})` : ""}`,
        group: "events" as const,
        event,
      };
    }),
    ...selectedNews.map((item) => ({
      id: `ticker-news-${item.id}`,
      text: item.date ? `News (${formatDate(item.date)}): ${item.title}` : `News: ${item.title}`,
      group: "news" as const,
      news: item,
    })),
    ...tickerSettings.extraItems.map((text, idx) => ({
      id: `ticker-extra-${idx}`,
      text,
      to: "news",
    })),
  ];

  return (
    <>
      <div className="top" aria-label="District notices bar">
        {tickerEnabled && tickerEntries.length > 0 ? (
          <div className="wrap ticker-bar">
            <span className="ticker-badge">{tickerLabel}</span>
            <div className="ticker-viewport">
              <div className="ticker-track">
                {[0, 1].map((copy) => (
                  <div className="ticker-group" key={copy} aria-hidden={copy === 1 || undefined}>
                    {tickerEntries.map((entryItem) => {
                      if ("news" in entryItem) {
                        return (
                          <button
                            key={`${copy}-${entryItem.id}`}
                            type="button"
                            className="ticker-link"
                            tabIndex={copy === 1 ? -1 : undefined}
                            onClick={() => setActiveNotice({ group: "news", item: entryItem.news })}
                          >
                            {entryItem.text}
                          </button>
                        );
                      }
                      if ("event" in entryItem) {
                        return (
                          <button
                            key={`${copy}-${entryItem.id}`}
                            type="button"
                            className="ticker-link"
                            tabIndex={copy === 1 ? -1 : undefined}
                            onClick={() =>
                              setActiveNotice({ group: "events", item: entryItem.event })
                            }
                          >
                            {entryItem.text}
                          </button>
                        );
                      }
                      return (
                        <Link
                          key={`${copy}-${entryItem.id}`}
                          className="ticker-link"
                          tabIndex={copy === 1 ? -1 : undefined}
                          to={routePath(entryItem.to)}
                        >
                          {entryItem.text}
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="wrap ticker-fallback">
            <span>{fallback?.locationText ?? ""}</span>
            <span>{fallback?.associationText ?? ""}</span>
          </div>
        )}
      </div>

      <ItemModal
        group={activeNotice?.group ?? "news"}
        item={activeNotice?.item ?? null}
        onClose={() => setActiveNotice(null)}
      />
    </>
  );
}
