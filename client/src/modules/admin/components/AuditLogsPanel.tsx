import { useState } from "react";
import { listAuditLogs } from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";

export default function AuditLogsPanel() {
  const [targetType, setTargetType] = useState("");
  const [search, setSearch] = useState("");

  const {
    data: logs,
    loading,
    error,
    retry,
  } = useAsyncData(() => listAuditLogs({ targetType, search, limit: 150 }), [targetType, search]);

  if (error) {
    return <AsyncStatus loading={false} error={error} onRetry={retry} />;
  }

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Activity Logs</h3>
          <p className="section-sub">Audit trail of sign-ins, roles, and content updates.</p>
        </div>
        <button type="button" className="btn outline btn-sm" onClick={retry}>
          Refresh
        </button>
      </div>

      <div className="rbac-filter-bar">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actor, action, or resource…"
          aria-label="Search audit logs"
        />
        <select
          value={targetType}
          onChange={(e) => setTargetType(e.target.value)}
          aria-label="Filter audit target type"
        >
          <option value="">All Resource Types</option>
          <option value="auth">Authentication & Passwords</option>
          <option value="media">Cloudinary Media</option>
          <option value="security">Permission Denials</option>
          <option value="admin">Admin Accounts</option>
          <option value="role">Roles</option>
          <option value="permission">Permissions</option>
          <option value="content">CMS Content</option>
          <option value="settings">Website Settings</option>
          <option value="enquiry">Contact Enquiries</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading activity logs…</p>
      ) : !logs || logs.length === 0 ? (
        <p className="muted">No audit log entries match the current filter.</p>
      ) : (
        <div className="rbac-table-wrap">
          <table className="rbac-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Date(entry.createdAt).toLocaleString()}</td>
                  <td>
                    <strong>{entry.actorName}</strong>
                    <div className="muted">{entry.actorEmail}</div>
                  </td>
                  <td>
                    <code>{entry.action}</code>
                  </td>
                  <td>
                    <span className="rbac-tag-chip">{entry.targetType}</span>{" "}
                    <span>{entry.targetLabel || entry.targetId}</span>
                  </td>
                  <td>
                    <code>
                      {Object.keys(entry.metadata || {}).length > 0
                        ? JSON.stringify(entry.metadata)
                        : "—"}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
