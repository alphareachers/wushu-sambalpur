import { hasPermission } from "../../../shared/permissions/permissions";
import type { AdminOverviewData, AdminPanelKey, AdminSectionKey, AuthUser } from "../../../types";
import {
  ActivityPulseChart,
  ContentDistributionChart,
  InteractiveMixDonut,
} from "./DashboardCharts";

export interface AdminOverviewPanelProps {
  user: AuthUser;
  overview: AdminOverviewData | null;
  onSelectSection: (key: AdminSectionKey) => void;
  onSelectPanel: (key: AdminPanelKey) => void;
}

const SECTION_BAR_META: {
  key: AdminSectionKey;
  label: string;
  tone: string;
  perm: Parameters<typeof hasPermission>[1];
}[] = [
  { key: "news", label: "News", tone: "tone-pink", perm: "news.view" },
  { key: "events", label: "Events", tone: "tone-gold", perm: "events.view" },
  { key: "gallery", label: "Gallery", tone: "tone-cyan", perm: "gallery.view" },
  { key: "dojos", label: "Dojos", tone: "tone-emerald", perm: "dojos.view" },
  { key: "members", label: "Members", tone: "tone-violet", perm: "members.view" },
  { key: "recognitions", label: "Recognitions", tone: "tone-amber", perm: "recognitions.view" },
  { key: "testimonials", label: "Testimonials", tone: "tone-cyan", perm: "recognitions.view" },
  { key: "faqs", label: "FAQs", tone: "tone-emerald", perm: "recognitions.view" },
];

export default function AdminOverviewPanel({
  user,
  overview,
  onSelectSection,
  onSelectPanel,
}: AdminOverviewPanelProps) {
  const counts = overview?.contentCounts ?? {};
  const visibleSections = SECTION_BAR_META.filter((item) => hasPermission(user, item.perm));
  const recentActivity = overview?.recentActivity ?? [];
  const canAudit = hasPermission(user, "audit.view");
  const canEnquiries = hasPermission(user, "enquiries.view");

  const totalLive = visibleSections.reduce(
    (sum, item) => sum + (counts[item.key]?.published ?? 0),
    0,
  );
  const totalHidden = visibleSections.reduce(
    (sum, item) => sum + (counts[item.key]?.hidden ?? 0),
    0,
  );
  const totalRecords = totalLive + totalHidden;
  const livePercent = totalRecords > 0 ? Math.round((totalLive / totalRecords) * 100) : 100;

  const chartBars = visibleSections.map((item) => {
    const stat = counts[item.key];
    return {
      key: item.key,
      label: item.label,
      tone: item.tone,
      published: stat?.published ?? 0,
      hidden: stat?.hidden ?? 0,
      total: stat?.total ?? 0,
    };
  });

  const dbOnline = overview?.dbState === "connected";
  const medals = overview?.medalStats;
  const enquiries = overview?.enquiryStats;

  return (
    <div className="rbac-main-area dash-overview-root">
      <section className="glass-panel dash-welcome-banner" aria-labelledby="overview-stats-heading">
        <div className="dash-welcome-copy">
          <span className="dash-live-pill">
            <span className={`dash-pulse-dot${dbOnline ? " is-online" : ""}`} aria-hidden="true" />
            Database: {dbOnline ? "Connected" : "Offline"} · {user.roleName || "Authorized"}
          </span>
          <h3 id="overview-stats-heading">District Command Overview</h3>
          <p className="section-sub">
            {totalLive} of {totalRecords} records live ({livePercent}% published) across{" "}
            {visibleSections.length} modules.
          </p>
        </div>

        <div className="dash-quick-badges">
          <div className="dash-mini-metric tone-pink">
            <strong>{livePercent}%</strong>
            <span>Published</span>
            <small>
              {totalLive}/{totalRecords} live
            </small>
          </div>
          {canEnquiries && enquiries && (
            <button
              type="button"
              className="dash-mini-metric dash-mini-btn tone-cyan"
              onClick={() => onSelectPanel("enquiries")}
            >
              <strong>{enquiries.total}</strong>
              <span>Enquiries</span>
              <small>{enquiries.newCount} new</small>
            </button>
          )}
          {medals && (
            <div className="dash-mini-metric tone-gold">
              <strong>{medals.total}</strong>
              <span>Medals</span>
              <small>
                {medals.gold}G · {medals.silver}S · {medals.bronze}B
              </small>
            </div>
          )}
          <div className="dash-mini-metric tone-emerald">
            <strong>{overview?.permissionCount ?? user.permissions.length}</strong>
            <span>Permissions</span>
            <small>{overview?.adminCount ?? "—"} admins</small>
          </div>
        </div>
      </section>

      <section className="dash-charts-grid" aria-label="Dashboard graphs and distribution">
        <ContentDistributionChart bars={chartBars} onSelectSection={onSelectSection} />
        <InteractiveMixDonut
          contentCounts={counts}
          enquiryStats={canEnquiries ? enquiries : null}
          medalStats={medals}
        />
        {canAudit && <ActivityPulseChart trend={overview?.activityTrend ?? []} />}
      </section>

      <section className="dash-detail-strip" aria-label="Operational statistics summary">
        {canEnquiries && enquiries && (
          <button
            type="button"
            className="glass-panel dash-detail-card tone-cyan"
            onClick={() => onSelectPanel("enquiries")}
          >
            <span className="dash-chart-kicker">Enquiry Pipeline</span>
            <div className="dash-detail-main">
              <strong>{enquiries.total} Total</strong>
              <span className="dash-detail-chip">{enquiries.newCount} New</span>
            </div>
            <p className="dash-detail-sub">
              {enquiries.inReviewCount} in review · {enquiries.resolvedCount} resolved
            </p>
          </button>
        )}

        {medals && (
          <div className="glass-panel dash-detail-card tone-gold">
            <span className="dash-chart-kicker">District Podium</span>
            <div className="dash-detail-main">
              <strong>{medals.total} Medals</strong>
              <span className="dash-detail-chip">{medals.gold} Gold</span>
            </div>
            <p className="dash-detail-sub">
              {medals.silver} Silver · {medals.bronze} Bronze recorded in news
            </p>
          </div>
        )}

        {typeof overview?.adminCount === "number" && (
          <button
            type="button"
            className="glass-panel dash-detail-card tone-violet"
            onClick={() => onSelectPanel("admins")}
          >
            <span className="dash-chart-kicker">RBAC &amp; Access</span>
            <div className="dash-detail-main">
              <strong>{overview.adminCount} Admins</strong>
              <span className="dash-detail-chip">{overview.roleCount ?? 0} Roles</span>
            </div>
            <p className="dash-detail-sub">
              {overview.permissionCount} active permissions on your account
            </p>
          </button>
        )}

        <div className="glass-panel dash-detail-card tone-emerald">
          <span className="dash-chart-kicker">Platform Services</span>
          <div className="dash-detail-main">
            <strong>{overview?.cloudinaryConfigured ? "Cloud Ready" : "Local Media"}</strong>
            <span className="dash-detail-chip">
              {overview?.smtpConfigured ? "Resend Active" : "SMTP Off"}
            </span>
          </div>
          <p className="dash-detail-sub">
            Cloudinary: {overview?.cloudinaryConfigured ? "Connected" : "Needs keys"} · DB:{" "}
            {dbOnline ? "Online" : "Offline"}
          </p>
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
