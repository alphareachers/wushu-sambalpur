import { useState } from "react";
import { Link } from "react-router-dom";
import { tickerSettings } from "../../../config/siteSettings";
import { getEvents } from "../../../services/eventsService";
import { getNewsSorted } from "../../../services/newsService";
import { getHomeContent } from "../../../services/siteContentService";
import type { NewsItem } from "../../../types";
import { useAsyncData } from "../../hooks/useAsyncData";
import { formatDate, formatDateRange } from "../../utils/dates";
import { routePath } from "../../utils/routing";
import { ItemModal } from "../modals/ItemModal";

export function TopTicker() {
  const [tickerNews, setTickerNews] = useState<NewsItem | null>(null);
  const { data } = useAsyncData(async () => {
    const [newsItems, events, homeData] = await Promise.all([
      getNewsSorted(),
      getEvents(),
      getHomeContent(),
    ]);
    return { newsItems, events, tickerFallback: homeData.tickerFallback };
  });

  const newsItems = data?.newsItems ?? [];
  const events = data?.events ?? [];
  const fallback = data?.tickerFallback;

  const tickerEntries: { id: string; text: string; news?: NewsItem; to?: string }[] = [
    ...newsItems.map((item) => ({
      id: `ticker-news-${item.id}`,
      text: item.date ? `${formatDate(item.date)}: ${item.title}` : item.title,
      news: item,
    })),
    ...events
      .filter((event) => event.registration)
      .map((event) => {
        const displayDate = formatDateRange(event.startDate, event.endDate);
        return {
          id: `ticker-event-${event.id}`,
          text: `Registration Open: ${event.title}${displayDate ? ` (${displayDate})` : ""}`,
          to: "events",
        };
      }),
    ...tickerSettings.extraItems.map((text, idx) => ({
      id: `ticker-extra-${idx}`,
      text,
      to: "news",
    })),
  ];

  return (
    <>
      <div className="top" aria-label="District updates bar">
        {tickerSettings.enabled && tickerEntries.length > 0 ? (
          <div className="wrap ticker-bar">
            <span className="ticker-badge">{tickerSettings.label}</span>
            <div className="ticker-viewport">
              <div className="ticker-track">
                {[0, 1].map((copy) => (
                  <div className="ticker-group" key={copy} aria-hidden={copy === 1 || undefined}>
                    {tickerEntries.map((entryItem) =>
                      entryItem.news ? (
                        <button
                          key={`${copy}-${entryItem.id}`}
                          type="button"
                          className="ticker-link"
                          tabIndex={copy === 1 ? -1 : undefined}
                          onClick={() => setTickerNews(entryItem.news ?? null)}
                        >
                          {entryItem.text}
                        </button>
                      ) : (
                        <Link
                          key={`${copy}-${entryItem.id}`}
                          className="ticker-link"
                          tabIndex={copy === 1 ? -1 : undefined}
                          to={routePath(entryItem.to ?? "news")}
                        >
                          {entryItem.text}
                        </Link>
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="wrap flex flex-wrap items-center justify-between gap-x-4">
            <span>{fallback?.locationText ?? ""}</span>
            <span>{fallback?.associationText ?? ""}</span>
          </div>
        )}
      </div>

      <ItemModal group="news" item={tickerNews} onClose={() => setTickerNews(null)} />
    </>
  );
}
