import type { NotificationType } from "../../notifications/notify";
import { pauseNotification, resumeNotification } from "../../notifications/notify";
import { useNotifications, useToast } from "../../notifications/useToast";

function StatusGlyph({ type, loading }: { type: NotificationType; loading?: boolean }) {
  if (loading) {
    return (
      <svg
        aria-hidden="true"
        className="notify-spinner"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M12 3a9 9 0 1 1-6.36 2.64" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === "success" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.5 12.5 2.4 2.4 4.8-5.2" />
        </>
      )}
      {type === "error" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m9.5 9.5 5 5m0-5-5 5" />
        </>
      )}
      {type === "warning" && (
        <>
          <path d="M12 3.8 21 19.5H3L12 3.8Z" />
          <path d="M12 10v4.2m0 2.8h.01" />
        </>
      )}
      {type === "info" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-8h.01" />
        </>
      )}
    </svg>
  );
}

export function NotificationViewport() {
  const items = useNotifications();
  const toast = useToast();

  if (items.length === 0) return null;

  return (
    <section
      className="notify-viewport"
      aria-label="Notifications"
      aria-relevant="additions removals"
    >
      {items.map((item) => {
        const isAlert = item.type === "error" || item.type === "warning";
        const pct =
          typeof item.progress === "number"
            ? Math.max(0, Math.min(100, Math.round(item.progress)))
            : null;
        return (
          <div
            key={item.id}
            role={isAlert ? "alert" : "status"}
            aria-live={isAlert ? "assertive" : "polite"}
            className={`notify-toast is-${item.type}${item.exiting ? " is-exiting" : ""}`}
            onMouseEnter={() => pauseNotification(item.id)}
            onMouseLeave={() => resumeNotification(item.id)}
            onFocus={() => pauseNotification(item.id)}
            onBlur={() => resumeNotification(item.id)}
          >
            <span className="notify-icon">
              <StatusGlyph type={item.type} loading={item.loading} />
            </span>

            <div className="notify-content">
              {item.title && <strong className="notify-title">{item.title}</strong>}
              <p className="notify-message">{item.message}</p>
              {pct !== null && item.loading && (
                <div className="notify-progress-track" aria-hidden="true">
                  <div className="notify-progress-fill" style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>

            <button
              type="button"
              className="notify-close"
              aria-label="Dismiss notification"
              onClick={() => toast.dismiss(item.id)}
            >
              ×
            </button>
          </div>
        );
      })}
    </section>
  );
}
