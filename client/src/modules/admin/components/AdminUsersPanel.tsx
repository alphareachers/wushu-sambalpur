import { useState, type FormEvent } from "react";
import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  listRoles,
  resendAdminInvite,
  updateAdminUser,
} from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import {
  prependItem,
  removeById,
  replaceById,
  useAsyncData,
} from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { notify } from "../../../shared/notifications/notify";
import { formatDate } from "../../../shared/utils/dates";
import type { AdminAccount, AuthUser } from "../../../types";
import AdminUserFormCard from "./AdminUserFormCard";

export interface AdminUsersPanelProps {
  user: AuthUser;
  onRbacChanged: () => Promise<void>;
}

export default function AdminUsersPanel({ user, onRbacChanged }: AdminUsersPanelProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    data,
    loading,
    error: loadError,
    retry,
    setData,
  } = useAsyncData(
    async () => {
      const [admins, roles] = await Promise.all([
        listAdminUsers({ search, roleId: roleFilter, status: statusFilter }),
        listRoles(),
      ]);
      return { admins, roles };
    },
    [search, roleFilter, statusFilter],
    { keepPrevious: true },
  );

  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">("closed");
  const [editing, setEditing] = useState<AdminAccount | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [setupMode, setSetupMode] = useState<"direct" | "invite">("direct");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const canCreate = hasPermission(user, "admins.create");
  const canEdit = hasPermission(user, "admins.edit");
  const canAssignRole = hasPermission(user, "admins.assign_role");
  const canDeactivate = hasPermission(user, "admins.deactivate");
  const canDelete = hasPermission(user, "admins.delete");

  function openCreate() {
    const roles = data?.roles ?? [];
    setEditing(null);
    setFullName("");
    setEmail("");
    setRoleId(roles.find((r) => !r.isSuperAdmin)?.id || roles[0]?.id || "");
    setIsActive(true);
    setSetupMode("direct");
    setPassword("");
    setConfirmPassword("");
    setFormMode("create");
    setActionError(null);
    setNotice(null);
  }

  function openEdit(target: AdminAccount) {
    setEditing(target);
    setFullName(target.name);
    setEmail(target.email);
    setRoleId(target.roleId);
    setIsActive(target.isActive);
    setFormMode("edit");
    setActionError(null);
    setNotice(null);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setNotice(null);
    setSaving(true);
    try {
      if (formMode === "create") {
        if (setupMode === "direct" && password !== confirmPassword) {
          const msg = "Password and confirmation do not match.";
          setActionError(msg);
          notify.error(msg);
          return;
        }
        const res = await createAdminUser({
          name: fullName.trim(),
          email: email.trim(),
          roleId,
          isActive,
          ...(setupMode === "direct" ? { password, confirmPassword } : {}),
        });
        setData((prev) => (prev ? { ...prev, admins: prependItem(prev.admins, res.item) } : prev));
        const msg = res.message || `User "${fullName.trim()}" created successfully.`;
        setNotice(msg);
        notify.success(msg);
      } else if (formMode === "edit" && editing) {
        const updated = await updateAdminUser(editing.id, {
          name: fullName.trim(),
          email: email.trim(),
          roleId: canAssignRole ? roleId : undefined,
          isActive: canDeactivate ? isActive : undefined,
        });
        setData((prev) => (prev ? { ...prev, admins: replaceById(prev.admins, updated) } : prev));
        const msg = `User account for ${email.trim()} updated successfully.`;
        setNotice(msg);
        notify.success(msg);
      }
      setFormMode("closed");
      await onRbacChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save admin account.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target: AdminAccount) {
    setActionError(null);
    setNotice(null);
    try {
      const updated = await updateAdminUser(target.id, { isActive: !target.isActive });
      setData((prev) => (prev ? { ...prev, admins: replaceById(prev.admins, updated) } : prev));
      const msg = `${target.email} has been ${target.isActive ? "deactivated" : "activated"}.`;
      setNotice(msg);
      notify.success(msg);
      await onRbacChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to change status.";
      setActionError(msg);
      notify.error(msg);
    }
  }

  async function handleResendInvite(target: AdminAccount) {
    setActionError(null);
    setNotice(null);
    try {
      const res = await resendAdminInvite(target.id);
      const msg = res.message || `Invitation resent to ${target.email}.`;
      setNotice(msg);
      notify.success(msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to resend invitation.";
      setActionError(msg);
      notify.error(msg);
    }
  }

  async function handleDelete(target: AdminAccount) {
    setActionError(null);
    setNotice(null);
    if (!window.confirm(`Delete administrator account "${target.email}"?`)) {
      return;
    }
    try {
      await deleteAdminUser(target.id);
      setData((prev) => (prev ? { ...prev, admins: removeById(prev.admins, target.id) } : prev));
      const msg = `Deleted administrator account "${target.email}".`;
      setNotice(msg);
      notify.success(msg);
      await onRbacChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to delete admin.";
      setActionError(msg);
      notify.error(msg);
    }
  }

  if (loadError) {
    return <AsyncStatus loading={false} error={loadError} onRetry={retry} />;
  }

  const roles = data?.roles ?? [];
  const admins = data?.admins ?? [];

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Admin Management</h3>
          <p className="section-sub">Manage user accounts and assigned roles.</p>
        </div>
        {canCreate && (
          <button type="button" className="btn primary" onClick={openCreate}>
            + Invite / Create Admin
          </button>
        )}
      </div>

      {formMode === "closed" && actionError && (
        <p className="rbac-error-msg" role="alert">
          {actionError}
        </p>
      )}
      {notice && <output className="rbac-success-msg">{notice}</output>}

      {formMode !== "closed" && (
        <AdminUserFormCard
          formMode={formMode}
          editingEmail={editing?.email}
          isEditingSelf={editing?.id === user.id}
          isActingSuperAdmin={Boolean(user.isSuperAdmin)}
          actionError={actionError}
          fullName={fullName}
          email={email}
          roleId={roleId}
          isActive={isActive}
          setupMode={setupMode}
          password={password}
          confirmPassword={confirmPassword}
          roles={roles}
          canAssignRole={canAssignRole}
          canDeactivate={canDeactivate}
          saving={saving}
          onClose={() => setFormMode("closed")}
          onSubmit={handleSave}
          onFullNameChange={setFullName}
          onEmailChange={setEmail}
          onRoleIdChange={setRoleId}
          onIsActiveChange={setIsActive}
          onSetupModeChange={setSetupMode}
          onPasswordChange={setPassword}
          onConfirmPasswordChange={setConfirmPassword}
        />
      )}

      <div className="rbac-filter-bar">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search admin name or email…"
          aria-label="Search admins"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter by role"
        >
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="pending_invite">Pending Activation</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {!data && loading ? (
        <p className="muted">Loading administrators…</p>
      ) : (
        <div className="rbac-table-wrap">
          <table className="rbac-table">
            <thead>
              <tr>
                <th>Admin</th>
                <th>Assigned Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <div className="muted">{item.email}</div>
                  </td>
                  <td>{item.roleName}</td>
                  <td>
                    <span className={`rbac-tag-chip status-${item.status}`}>
                      {item.status === "pending_invite"
                        ? "Pending Invite"
                        : item.isActive
                          ? "Active"
                          : "Inactive"}
                    </span>
                  </td>
                  <td>{item.createdAt ? formatDate(item.createdAt.slice(0, 10)) : "—"}</td>
                  <td>
                    {item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : "Never"}
                  </td>
                  <td className="rbac-actions-cell">
                    {(() => {
                      const canManagePeer =
                        user.isSuperAdmin ||
                        item.id === user.id ||
                        (!item.isSuperAdmin && item.roleId !== user.roleId);
                      return (
                        <>
                          {canEdit && canManagePeer && (
                            <button
                              type="button"
                              className="btn outline btn-sm"
                              onClick={() => openEdit(item)}
                            >
                              Edit
                            </button>
                          )}
                          {canCreate && canManagePeer && item.status === "pending_invite" && (
                            <button
                              type="button"
                              className="btn outline btn-sm"
                              onClick={() => void handleResendInvite(item)}
                            >
                              Resend Invite
                            </button>
                          )}
                          {canDeactivate && item.id !== user.id && canManagePeer && (
                            <button
                              type="button"
                              className="btn outline btn-sm"
                              onClick={() => void handleToggleActive(item)}
                            >
                              {item.isActive ? "Deactivate" : "Activate"}
                            </button>
                          )}
                          {canDelete && item.id !== user.id && canManagePeer && (
                            <button
                              type="button"
                              className="btn outline btn-sm rbac-danger-btn"
                              onClick={() => void handleDelete(item)}
                            >
                              Delete
                            </button>
                          )}
                        </>
                      );
                    })()}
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
