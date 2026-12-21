import { hasPermission } from "../../../shared/permissions/permissions";
import type { AdminOverviewData, AdminPanelKey, AdminSectionKey, AuthUser } from "../../../types";

export interface AdminOverviewPanelProps {
  user: AuthUser;
  overview: AdminOverviewData | null;
  onSelectSection: (key: AdminSectionKey) => void;
  onSelectPanel: (key: AdminPanelKey) => void;
}

const SECTION_KPI_META: {
  key: AdminSectionKey;
  label: string;
  perm: Parameters<typeof hasPermission>[1];
}[] = [
  { key: "news", label: "News Dispatches", perm: "news.view" },
  { key: "events", label: "Camps & Events", perm: "events.view" },
  { key: "gallery", label: "Gallery & Media", perm: "gallery.view" },
  { key: "dojos", label: "Affiliated Dojos", perm: "dojos.view" },
  { key: "members", label: "Association Members", perm: "members.view" },
  { key: "recognitions", label: "Recognitions", perm: "recognitions.view" },
];

export default function AdminOverviewPanel({
  user,
  overview,
  onSelectSection,
  onSelectPanel,
}: AdminOverviewPanelProps) {
  const counts = overview?.contentCounts;
  const visibleSectionCards = SECTION_KPI_META.filter((item) => hasPermission(user, item.perm));
  const recentActivity = overview?.recentActivity ?? [];
  const canAudit = hasPermission(user, "audit.view");

  return (
    <div className="rbac-main-area">
      <section className="glass-panel rbac-panel" aria-labelledby="overview-stats-heading">
        <div className="rbac-section-head">
          <div>
            <h3 id="overview-stats-heading">Overview</h3>
          </div>
          {overview && (
            <span className="status-pill">
              Database: {overview.dbState === "connected" ? "Connected" : "Offline"}
            </span>
          )}
        </div>

        <div className="rbac-overview-kpis">
          {visibleSectionCards.map((card) => {
            const stat = counts?.[card.key];
            return (
              <button
                key={card.key}
                type="button"
                className="glass-card rbac-kpi-card"
                onClick={() => onSelectSection(card.key)}
              >
                <span className="rbac-kpi-label">{card.label}</span>
                <strong className="rbac-kpi-value">{stat ? stat.published : "—"}</strong>
                <span className="rbac-kpi-sub">
                  {stat ? `${stat.total} total (${stat.hidden} hidden)` : "Click to open section"}
                </span>
              </button>
            );
          })}

          {typeof overview?.adminCount === "number" && (
            <button
              type="button"
              className="glass-card rbac-kpi-card"
              onClick={() => onSelectPanel("admins")}
            >
              <span className="rbac-kpi-label">Admins</span>
              <strong className="rbac-kpi-value">{overview.adminCount}</strong>
              <span className="rbac-kpi-sub">Manage accounts</span>
            </button>
          )}

          {typeof overview?.roleCount === "number" && (
            <button
              type="button"
              className="glass-card rbac-kpi-card"
              onClick={() => onSelectPanel("roles")}
            >
              <span className="rbac-kpi-label">Roles</span>
              <strong className="rbac-kpi-value">{overview.roleCount}</strong>
              <span className="rbac-kpi-sub">Manage roles</span>
            </button>
          )}

          <div className="glass-card rbac-kpi-card is-static">
            <span className="rbac-kpi-label">Email Recovery</span>
            <strong className="rbac-kpi-value">
              {overview?.smtpConfigured ? "Active" : "Not Configured"}
            </strong>
            <span className="rbac-kpi-sub">
              {overview?.smtpConfigured ? "Resend active" : "Add RESEND_API_KEY"}
            </span>
          </div>

          <div className="glass-card rbac-kpi-card is-static">
            <span className="rbac-kpi-label">Cloud Media</span>
            <strong className="rbac-kpi-value">
              {overview?.cloudinaryConfigured ? "Active" : "Not Configured"}
            </strong>
            <span className="rbac-kpi-sub">
              {overview?.cloudinaryConfigured ? "Cloudinary ready" : "Add CLOUDINARY_* keys"}
            </span>
          </div>
        </div>
      </section>

      {canAudit && (
        <section className="glass-panel rbac-panel" aria-labelledby="overview-activity-heading">
          <div className="rbac-section-head">
            <div>
              <h3 id="overview-activity-heading">Recent Activity</h3>
            </div>
            <button
              type="button"
              className="btn outline btn-sm"
              onClick={() => onSelectPanel("audit")}
            >
              View All Logs →
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <p className="muted">No recent activity entries available yet.</p>
          ) : (
            <div className="rbac-table-wrap">
              <table className="rbac-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivity.map((entry) => (
                    <tr key={entry.id}>
                      <td>{new Date(entry.createdAt).toLocaleString()}</td>
                      <td>{entry.actorName || entry.actorEmail || "System"}</td>
                      <td>
                        <code>{entry.action}</code>
                      </td>
                      <td>{entry.targetLabel || entry.targetType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
