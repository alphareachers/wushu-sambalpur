import { useState } from "react";
import {
  listAdminSection,
  setAdminRecordNoticeDisplay,
  type AdminRecordEnvelope,
} from "../../../services/adminContentService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { replaceById, useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { notify } from "../../../shared/notifications/notify";
import { selectNoticeEvents, selectNoticeNews, getNoticeMode } from "../../../shared/utils/notices";
import type { AuthUser, EventItem, NewsItem, NoticeDisplayMode } from "../../../types";

export function NoticeModeSelect({
  id,
  value,
  disabled,
  ariaLabel,
  onChange,
}: {
  id?: string;
  value: NoticeDisplayMode;
  disabled?: boolean;
  ariaLabel?: string;
  onChange: (next: NoticeDisplayMode) => void;
}) {
  return (
    <select
      id={id}
      className="admin-notice-select"
      aria-label={ariaLabel ?? "Notice section visibility"}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as NoticeDisplayMode)}
    >
      <option value="auto">Notice: Auto (Top 3)</option>
      <option value="show">Notice: Always Show</option>
      <option value="hide">Notice: Hide</option>
    </select>
  );
}

export function AdminNoticeControls({ user }: { user: AuthUser }) {
  const canManage = hasPermission(user, "notices.manage");
  const canViewNews = hasPermission(user, "news.view");
  const canViewEvents = hasPermission(user, "events.view");

  const { data, loading, error, retry, setData } = useAsyncData(async () => {
    if (!canManage) return { news: [], events: [] };
    const [newsRes, eventsRes] = await Promise.all([
      canViewNews ? listAdminSection("news") : Promise.resolve({ ok: true as const, items: [] }),
      canViewEvents
        ? listAdminSection("events")
        : Promise.resolve({ ok: true as const, items: [] }),
    ]);
    return {
      news: newsRes.ok ? newsRes.items : [],
      events: eventsRes.ok ? eventsRes.items : [],
    };
  }, [canManage, canViewNews, canViewEvents]);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!canManage) return null;
  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const publishedEvents = data.events.filter((e) => !e.hidden) as unknown as EventItem[];
  const publishedNews = data.news.filter((n) => !n.hidden) as unknown as NewsItem[];
  const activeEvents = selectNoticeEvents(publishedEvents, 3);
  const activeNews = selectNoticeNews(publishedNews, 3);

  async function handleModeChange(
    section: "news" | "events",
    item: AdminRecordEnvelope,
    next: NoticeDisplayMode,
  ) {
    setBusyId(`${section}:${item.id}`);
    setFeedback(null);
    const res = await setAdminRecordNoticeDisplay(section, item.id, next);
    setBusyId(null);
    if (!res.ok) {
      setFeedback(res.message);
      notify.error(res.message);
      return;
    }
    setData((prev) => (prev ? { ...prev, [section]: replaceById(prev[section], res.item) } : prev));
    const msg = `Updated notice display for "${String(item.title || item.id)}".`;
    setFeedback(msg);
    notify.success(msg);
  }

  return (
    <div className="admin-notice-manager">
      <div className="rbac-section-head">
        <div>
          <h4>Public Notice Section Selection</h4>
          <p className="section-sub">
            Defaults to the top 3 events and top 3 news items. Pin any item to Always Show or Hide
            it from the public notice bar.
          </p>
        </div>
        <span className="status-pill">
          {activeEvents.length} Events · {activeNews.length} News Active
        </span>
      </div>

      {feedback && <output className="rbac-success-msg">{feedback}</output>}

      {(canViewEvents || canViewNews) && (
        <div className="rbac-split-grid">
          {canViewEvents && (
            <div className="admin-notice-column">
              <h5>Events in Notices</h5>
              <div className="admin-notice-list">
                {data.events.map((item) => {
                  const mode = getNoticeMode({
                    noticeDisplay: item.noticeDisplay as NoticeDisplayMode | undefined,
                  });
                  const isActive =
                    !item.hidden && activeEvents.some((active) => active.id === item.id);
                  return (
                    <div key={item.id} className="admin-notice-row">
                      <div className="admin-notice-meta">
                        <strong>{String(item.title || item.id)}</strong>
                        <span className="admin-record-meta">
                          {item.hidden
                            ? "Hidden record"
                            : isActive
                              ? "Showing in notices"
                              : "Not in top 3"}
                        </span>
                      </div>
                      <NoticeModeSelect
                        value={mode}
                        disabled={busyId === `events:${item.id}`}
                        ariaLabel={`Notice display for ${String(item.title || item.id)}`}
                        onChange={(next) => void handleModeChange("events", item, next)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {canViewNews && (
            <div className="admin-notice-column">
              <h5>News in Notices</h5>
              <div className="admin-notice-list">
                {data.news.map((item) => {
                  const mode = getNoticeMode({
                    noticeDisplay: item.noticeDisplay as NoticeDisplayMode | undefined,
                  });
                  const isActive =
                    !item.hidden && activeNews.some((active) => active.id === item.id);
                  return (
                    <div key={item.id} className="admin-notice-row">
                      <div className="admin-notice-meta">
                        <strong>{String(item.title || item.id)}</strong>
                        <span className="admin-record-meta">
                          {item.hidden
                            ? "Hidden record"
                            : isActive
                              ? "Showing in notices"
                              : "Not in top 3"}
                        </span>
                      </div>
                      <NoticeModeSelect
                        value={mode}
                        disabled={busyId === `news:${item.id}`}
                        ariaLabel={`Notice display for ${String(item.title || item.id)}`}
                        onChange={(next) => void handleModeChange("news", item, next)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
