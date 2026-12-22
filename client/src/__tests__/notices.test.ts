import { describe, expect, it } from "vitest";
import { events } from "../data";
import { news } from "../data";
import { selectNoticeEvents, selectNoticeNews } from "../shared/utils/notices";

describe("notice section selection", () => {
  it("selects top 3 newest news and top 3 upcoming-first events by default", () => {
    const selectedNews = selectNoticeNews(news, 3);
    expect(selectedNews).toHaveLength(Math.min(3, news.length));
    for (let i = 1; i < selectedNews.length; i += 1) {
      expect(selectedNews[i - 1].date >= selectedNews[i].date).toBe(true);
    }

    const selectedEvents = selectNoticeEvents(events, 3);
    expect(selectedEvents).toHaveLength(Math.min(3, events.length));
    const upcomingCount = events.filter((e) => e.status === "upcoming").length;
    if (upcomingCount >= 3) {
      expect(selectedEvents.every((e) => e.status === "upcoming")).toBe(true);
    }
  });

  it("allows admin to pin a particular older news or event to notices", () => {
    const customNews = news.map((item) =>
      item.id === "dibyakanti-oram" ? { ...item, noticeDisplay: "show" as const } : item,
    );
    const selectedNews = selectNoticeNews(customNews, 3);
    expect(selectedNews.some((item) => item.id === "dibyakanti-oram")).toBe(true);
    expect(selectedNews[0].id).toBe("dibyakanti-oram");
    expect(new Set(selectedNews.map((n) => n.id)).size).toBe(selectedNews.length);

    const customEvents = events.map((ev) =>
      ev.status === "past" ? { ...ev, noticeDisplay: "show" as const } : ev,
    );
    const selectedEvents = selectNoticeEvents(customEvents, 3);
    expect(selectedEvents.some((ev) => ev.status === "past")).toBe(true);
  });

  it("excludes hidden notice items and fills top 3 from remaining eligible records", () => {
    const sortedDefault = selectNoticeNews(news, 3);
    const hiddenId = sortedDefault[0].id;
    const customNews = news.map((item) =>
      item.id === hiddenId ? { ...item, noticeDisplay: "hide" as const } : item,
    );
    const updated = selectNoticeNews(customNews, 3);
    expect(updated.some((item) => item.id === hiddenId)).toBe(false);
    expect(updated).toHaveLength(3);
  });
});
