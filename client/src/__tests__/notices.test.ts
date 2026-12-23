import { describe, expect, it } from "vitest";
import { events, news } from "../data";
import { getEventStatus } from "../shared/utils/dates";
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
    const upcomingCount = events.filter((e) => getEventStatus(e) === "upcoming").length;
    if (upcomingCount >= 3) {
      expect(selectedEvents.every((e) => getEventStatus(e) === "upcoming")).toBe(true);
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
      getEventStatus(ev) === "past" ? { ...ev, noticeDisplay: "show" as const } : ev,
    );
    const selectedEvents = selectNoticeEvents(customEvents, 3);
    expect(selectedEvents.some((ev) => getEventStatus(ev) === "past")).toBe(true);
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

  it("computes upcoming vs past dynamically from endDate and startDate", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

    expect(getEventStatus({ startDate: yesterdayIso, endDate: yesterdayIso })).toBe("past");
    expect(getEventStatus({ startDate: yesterdayIso, endDate: tomorrowIso })).toBe("upcoming");
  });
});
