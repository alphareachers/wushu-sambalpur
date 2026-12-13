import { useMemo, useState } from "react";
import { ItemModal } from "../../../../shared/components/modals/ItemModal";
import { formatDateRange } from "../../../../shared/utils/dates";
import type { EventItem } from "../../../../types";
import {
  MONTH_NAMES,
  WEEKDAYS,
  dayKey,
  makeLocalDate,
  parseEventDateRange,
} from "./eventDateParser";
import type { ParsedEvent } from "./eventDateParser";

/** Interactive monthly calendar for Sambalpur Wushu camps, workshops, and tournaments. */
export function EventsCalendar({ events }: { events: EventItem[] }) {
  const parsedEvents = useMemo<ParsedEvent[]>(() => {
    const list: ParsedEvent[] = [];
    for (const event of events) {
      const range = parseEventDateRange(event.startDate, event.endDate);
      if (!range) continue;
      list.push({
        event,
        start: range.start,
        end: range.end,
        startKey: dayKey(range.start),
        endKey: dayKey(range.end),
      });
    }
    return list.sort((a, b) => a.startKey - b.startKey);
  }, [events]);

  const eventMonths = useMemo(() => {
    const seen = new Map<string, { year: number; month: number; label: string; firstDate: Date }>();
    for (const item of parsedEvents) {
      const y = item.start.getFullYear();
      const m = item.start.getMonth();
      const key = `${y}-${m}`;
      if (!seen.has(key)) {
        seen.set(key, {
          year: y,
          month: m,
          label: `${MONTH_NAMES[m].slice(0, 3)} ${y}`,
          firstDate: item.start,
        });
      }
    }
    return [...seen.values()];
  }, [parsedEvents]);

  const defaultEvent =
    parsedEvents.find((item) => item.event.status === "upcoming") ?? parsedEvents[0] ?? null;

  const [viewYear, setViewYear] = useState(() => (defaultEvent?.start ?? new Date()).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (defaultEvent?.start ?? new Date()).getMonth());
  const [selectedDate, setSelectedDate] = useState<Date>(() => defaultEvent?.start ?? new Date());
  const [modalEvent, setModalEvent] = useState<EventItem | null>(null);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const selectedKey = dayKey(selectedDate);

  const monthEvents = useMemo(() => {
    const monthStart = viewYear * 10000 + (viewMonth + 1) * 100 + 1;
    const monthEnd = viewYear * 10000 + (viewMonth + 1) * 100 + daysInMonth;
    return parsedEvents.filter((item) => item.endKey >= monthStart && item.startKey <= monthEnd);
  }, [parsedEvents, viewYear, viewMonth, daysInMonth]);

  const selectedEvents = useMemo(
    () => parsedEvents.filter((item) => selectedKey >= item.startKey && selectedKey <= item.endKey),
    [parsedEvents, selectedKey],
  );

  function shiftMonth(delta: number) {
    const target = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
    const firstInTarget = parsedEvents.find(
      (item) =>
        item.start.getFullYear() === target.getFullYear() &&
        item.start.getMonth() === target.getMonth(),
    );
    setSelectedDate(firstInTarget ? firstInTarget.start : target);
  }

  function jumpToMonth(year: number, month: number, firstDate: Date) {
    setViewYear(year);
    setViewMonth(month);
    setSelectedDate(firstDate);
  }

  const formattedSelected = `${selectedDate.getDate()} ${MONTH_NAMES[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;

  return (
    <>
      <div className="events-calendar-panel glass-panel">
        <div className="cal-grid-wrap">
          <div className="cal-header">
            <button
              type="button"
              className="icon cal-nav-btn"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              ‹
            </button>
            <div className="cal-title-group">
              <p className="section-label">Event Calendar</p>
              <h3>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h3>
            </div>
            <button
              type="button"
              className="icon cal-nav-btn"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          {eventMonths.length > 0 && (
            <div className="cal-month-pills" aria-label="Jump to active event months">
              {eventMonths.map((item) => {
                const isActiveMonth = item.year === viewYear && item.month === viewMonth;
                return (
                  <button
                    key={`${item.year}-${item.month}`}
                    type="button"
                    className={`cal-pill-btn ${isActiveMonth ? "active" : ""}`}
                    onClick={() => jumpToMonth(item.year, item.month, item.firstDate)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="cal-weekdays" aria-hidden="true">
            {WEEKDAYS.map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div
            className="cal-days"
            role="grid"
            aria-label={`${MONTH_NAMES[viewMonth]} ${viewYear} schedule`}
          >
            {Array.from({ length: firstWeekday }, (_, i) => (
              <span key={`blank-${i}`} className="cal-day-spacer" aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const dayNum = index + 1;
              const dateObj = makeLocalDate(viewYear, viewMonth, dayNum);
              const key = dayKey(dateObj);
              const matches = parsedEvents.filter(
                (item) => key >= item.startKey && key <= item.endKey,
              );
              const hasEvent = matches.length > 0;
              const hasUpcoming = matches.some((m) => m.event.status !== "past");
              const isSelected = key === selectedKey;

              return (
                <button
                  key={key}
                  type="button"
                  className={`cal-day ${hasEvent ? "has-event" : ""} ${hasEvent && !hasUpcoming ? "is-past" : ""} ${
                    isSelected ? "is-selected" : ""
                  }`}
                  aria-pressed={isSelected}
                  aria-label={`${dayNum} ${MONTH_NAMES[viewMonth]} ${viewYear}${
                    hasEvent ? `, ${matches.length} scheduled camp or event` : ""
                  }`}
                  onClick={() => setSelectedDate(dateObj)}
                >
                  <span>{dayNum}</span>
                  {hasEvent && <span className="cal-event-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="cal-details-wrap">
          <div className="cal-details-head">
            <p className="section-label">Selected Date</p>
            <h4>{formattedSelected}</h4>
          </div>

          {selectedEvents.length > 0 ? (
            <div className="cal-event-list">
              {selectedEvents.map(({ event }) => (
                <article className="cal-event-card" key={event.id}>
                  <div className="card-badges">
                    {event.category && <span className="category-pill">{event.category}</span>}
                    {event.status && (
                      <span className="status-pill">
                        {event.registration
                          ? "Registration Open"
                          : event.status === "past"
                            ? "Past"
                            : "Upcoming"}
                      </span>
                    )}
                  </div>
                  <h5>{event.title}</h5>
                  <p className="cal-event-meta">
                    {formatDateRange(event.startDate, event.endDate)}
                  </p>
                  {event.venue && <p className="cal-event-meta">{event.venue}</p>}
                  {event.summary && <p className="cal-event-summary">{event.summary}</p>}
                  <button type="button" className="text-link" onClick={() => setModalEvent(event)}>
                    Camp &amp; Event Details ↗
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="cal-empty-day">
              <p>No camps or events scheduled on {formattedSelected}.</p>
              {monthEvents.length > 0 ? (
                <div className="cal-month-quick">
                  <strong>Scheduled in {MONTH_NAMES[viewMonth]}:</strong>
                  {monthEvents.map(({ event, start }) => (
                    <button
                      key={event.id}
                      type="button"
                      className="cal-quick-link"
                      onClick={() => setSelectedDate(start)}
                    >
                      <span>{formatDateRange(event.startDate, event.endDate)}</span>
                      <strong>{event.title}</strong>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted-note">
                  Use the month pills on the left to jump to active camp and tournament dates.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <ItemModal group="events" item={modalEvent} onClose={() => setModalEvent(null)} />
    </>
  );
}
