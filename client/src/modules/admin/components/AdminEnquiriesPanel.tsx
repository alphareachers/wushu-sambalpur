import { useState } from "react";
import {
  deleteAdminEnquiry,
  listAdminEnquiries,
  updateAdminEnquiry,
} from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { removeById, replaceById, useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { notify } from "../../../shared/notifications/notify";
import type { AdminEnquiryItem, AuthUser } from "../../../types";

export interface AdminEnquiriesPanelProps {
  user: AuthUser;
}

export default function AdminEnquiriesPanel({ user }: AdminEnquiriesPanelProps) {
  const {
    data: items,
    loading,
    error: loadError,
    retry,
    setData,
  } = useAsyncData(() => listAdminEnquiries(), [], { keepPrevious: true });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const canManage = hasPermission(user, "enquiries.manage");
  const canDelete = hasPermission(user, "enquiries.delete");

  async function handleStatusChange(item: AdminEnquiryItem, status: AdminEnquiryItem["status"]) {
    setActionError(null);
    setBusyId(item.id);
    try {
      const updated = await updateAdminEnquiry(item.id, { status, notes: item.notes });
      setData((prev) => (prev ? replaceById(prev, updated) : prev));
      notify.success(`Enquiry from "${item.senderName}" marked as ${status.replace("_", " ")}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update enquiry.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: AdminEnquiryItem) {
    if (!window.confirm(`Delete enquiry from "${item.senderName}"?`)) return;
    setActionError(null);
    setBusyId(item.id);
    try {
      await deleteAdminEnquiry(item.id);
      setData((prev) => (prev ? removeById(prev, item.id) : prev));
      notify.success(`Deleted enquiry from "${item.senderName}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete enquiry.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setBusyId(null);
    }
  }

  if (!items && (loading || loadError)) {
    return <AsyncStatus loading={loading} error={loadError} onRetry={retry} />;
  }
  if (!items) {
    return <AsyncStatus loading={false} error={loadError} onRetry={retry} />;
  }

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Enquiries</h3>
          <p className="section-sub">
            Saved in MongoDB and emailed automatically to active Super Admin recipients.
          </p>
        </div>
        <button type="button" className="btn outline btn-sm" onClick={retry}>
          Refresh
        </button>
      </div>

      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}

      {items.length === 0 ? (
        <p className="muted">No enquiry records found in the database yet.</p>
      ) : (
        <div className="rbac-table-wrap">
          <table className="rbac-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Sender</th>
                <th>Topic</th>
                <th>Message</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}</td>
                  <td>
                    <strong>{item.senderName}</strong>
                    <div className="muted">{item.phone}</div>
                    {item.email && <div className="muted">{item.email}</div>}
                  </td>
                  <td>
                    {item.topic}
                    {item.dojoDetails && <div className="muted">{item.dojoDetails}</div>}
                  </td>
                  <td>{item.message}</td>
                  <td>
                    <span className="rbac-tag-chip">{item.status}</span>
                  </td>
                  <td className="rbac-actions-cell">
                    {canManage && (
                      <select
                        value={item.status}
                        disabled={busyId === item.id}
                        aria-label={`Status for ${item.senderName}`}
                        onChange={(e) =>
                          void handleStatusChange(
                            item,
                            e.target.value as AdminEnquiryItem["status"],
                          )
                        }
                      >
                        <option value="new">New</option>
                        <option value="in_review">In Review</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        className="btn outline btn-sm rbac-danger-btn"
                        onClick={() => void handleDelete(item)}
                      >
                        Delete
                      </button>
                    )}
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
