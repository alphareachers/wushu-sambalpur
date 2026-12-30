import { useMemo, useState, type FormEvent } from "react";
import {
  listRegistryPermissions,
  listRoles,
  setPermissionRoles,
  updatePermissionMeta,
} from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { replaceById, useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { notify } from "../../../shared/notifications/notify";
import type { AuthUser, RbacRole, RegistryPermission } from "../../../types";

export interface PermissionMatrixPanelProps {
  user: AuthUser;
  onRbacChanged: () => Promise<void>;
}

export default function PermissionMatrixPanel({ user, onRbacChanged }: PermissionMatrixPanelProps) {
  const {
    data,
    loading,
    error: loadError,
    retry,
    setData,
  } = useAsyncData(
    async () => {
      const [permData, roles] = await Promise.all([listRegistryPermissions(), listRoles()]);
      return { categories: permData.categories, permissions: permData.items, roles };
    },
    [],
    { keepPrevious: true },
  );

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [assignTarget, setAssignTarget] = useState<RegistryPermission | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [metaTarget, setMetaTarget] = useState<RegistryPermission | null>(null);
  const [metaName, setMetaName] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const canAssign =
    hasPermission(user, "permissions.assign") && hasPermission(user, "permissions.remove");
  const canEditMeta = hasPermission(user, "permissions.edit_meta");

  const filtered = useMemo(() => {
    const list = data?.permissions ?? [];
    const term = search.trim().toLowerCase();
    return list.filter((item) => {
      if (categoryFilter && item.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        item.name.toLowerCase().includes(term) ||
        item.id.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term)
      );
    });
  }, [data, categoryFilter, search]);

  function openAssignModal(perm: RegistryPermission) {
    setMetaTarget(null);
    setAssignTarget(perm);
    setSelectedRoleIds(perm.roles.map((r) => r.id));
    setActionError(null);
    setNotice(null);
  }

  function openMetaModal(perm: RegistryPermission) {
    setAssignTarget(null);
    setMetaTarget(perm);
    setMetaName(perm.name);
    setMetaDesc(perm.description);
    setActionError(null);
    setNotice(null);
  }

  function toggleRoleSelection(role: RbacRole) {
    if (role.isSuperAdmin) return;
    setSelectedRoleIds((prev) =>
      prev.includes(role.id) ? prev.filter((id) => id !== role.id) : [...prev, role.id],
    );
  }

  async function saveRoleAssignments(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!assignTarget) return;
    setSaving(true);
    setActionError(null);
    try {
      await setPermissionRoles(assignTarget.id, selectedRoleIds);
      const nextRoleSummaries = (data?.roles ?? [])
        .filter(
          (role) =>
            selectedRoleIds.includes(role.id) ||
            (role.isSuperAdmin && assignTarget.roles.some((ar) => ar.id === role.id)),
        )
        .map((role) => ({ id: role.id, name: role.name, isSuperAdmin: role.isSuperAdmin }));
      setData((prev) =>
        prev
          ? {
              ...prev,
              permissions: replaceById(prev.permissions, {
                ...assignTarget,
                roleCount: nextRoleSummaries.length,
                roles: nextRoleSummaries,
              }),
            }
          : prev,
      );
      const msg = `Permissions saved for "${assignTarget.id}".`;
      setNotice(msg);
      notify.success(msg);
      setAssignTarget(null);
      await onRbacChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update permission assignments.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function saveMetadata(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!metaTarget) return;
    setSaving(true);
    setActionError(null);
    try {
      const updated = await updatePermissionMeta(metaTarget.id, {
        name: metaName.trim(),
        description: metaDesc.trim(),
      });
      setData((prev) =>
        prev ? { ...prev, permissions: replaceById(prev.permissions, updated) } : prev,
      );
      const msg = `Permission "${metaTarget.id}" updated successfully.`;
      setNotice(msg);
      notify.success(msg);
      setMetaTarget(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save permission metadata.";
      setActionError(msg);
      notify.error(msg);
    } finally {
      setSaving(false);
    }
  }

  if (!data && (loading || loadError)) {
    return <AsyncStatus loading={loading} error={loadError} onRetry={retry} />;
  }
  if (!data) {
    return <AsyncStatus loading={false} error={loadError} onRetry={retry} />;
  }

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Permission Management</h3>
          <p className="section-sub">Manage module access across roles.</p>
        </div>
        <span className="rbac-tag-chip">{data.permissions.length} Registered Permissions</span>
      </div>

      {actionError && (
        <p className="form-error" role="alert">
          {actionError}
        </p>
      )}
      {notice && <output className="rbac-success-msg">{notice}</output>}

      {assignTarget && (
        <form className="rbac-editor-card" onSubmit={saveRoleAssignments}>
          <div className="rbac-section-head">
            <h4>
              Assign "{assignTarget.name}" ({assignTarget.id}) to Roles
            </h4>
            <button
              type="button"
              className="btn outline btn-sm"
              onClick={() => setAssignTarget(null)}
            >
              Close
            </button>
          </div>
          <div className="perm-items-grid">
            {data.roles
              .filter((role) => user.isSuperAdmin || !role.isSuperAdmin)
              .map((role) => {
                const roleInputId = `perm-assign-role-${role.id}`;
                return (
                  <div key={role.id} className="perm-checkbox-row">
                    <input
                      id={roleInputId}
                      type="checkbox"
                      checked={selectedRoleIds.includes(role.id)}
                      disabled={role.isSuperAdmin}
                      onChange={() => toggleRoleSelection(role)}
                    />
                    <label htmlFor={roleInputId}>
                      <strong>{role.name}</strong>
                      <span className="perm-checkbox-desc">
                        {role.isSuperAdmin
                          ? "Always includes all system capabilities."
                          : role.description || "Custom role"}
                      </span>
                    </label>
                  </div>
                );
              })}
          </div>
          <div className="rbac-form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Save Role Assignments"}
            </button>
          </div>
        </form>
      )}

      {metaTarget && (
        <form className="rbac-editor-card" onSubmit={saveMetadata}>
          <div className="rbac-section-head">
            <h4>Edit Permission Label: {metaTarget.id}</h4>
            <button
              type="button"
              className="btn outline btn-sm"
              onClick={() => setMetaTarget(null)}
            >
              Close
            </button>
          </div>
          <div className="rbac-form-grid">
            <div className="rbac-field">
              <label htmlFor="perm-meta-name">Display Name</label>
              <input
                id="perm-meta-name"
                type="text"
                value={metaName}
                onChange={(e) => setMetaName(e.target.value)}
                required
              />
            </div>
            <div className="rbac-field">
              <label htmlFor="perm-meta-desc">Description</label>
              <input
                id="perm-meta-desc"
                type="text"
                value={metaDesc}
                onChange={(e) => setMetaDesc(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="rbac-form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Update Description"}
            </button>
          </div>
        </form>
      )}

      <div className="rbac-filter-bar">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search permissions…"
          aria-label="Search permissions registry"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {data.categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="rbac-table-wrap">
        <table className="rbac-table">
          <thead>
            <tr>
              <th>Permission</th>
              <th>Category</th>
              <th>Description</th>
              <th>Roles Using It</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((perm) => (
              <tr key={perm.id}>
                <td>
                  <strong>{perm.name}</strong>
                  <div>
                    <code>{perm.id}</code>
                  </div>
                </td>
                <td>{perm.category}</td>
                <td>{perm.description}</td>
                <td>
                  <div>{perm.roleCount} role(s)</div>
                  <div className="admin-permissions-pills">
                    {perm.roles.map((r) => (
                      <span key={r.id} className="rbac-tag-chip">
                        {r.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="rbac-actions-cell">
                  {canAssign && (
                    <button
                      type="button"
                      className="btn outline btn-sm"
                      onClick={() => openAssignModal(perm)}
                    >
                      Manage Roles
                    </button>
                  )}
                  {canEditMeta && (
                    <button
                      type="button"
                      className="btn outline btn-sm"
                      onClick={() => openMetaModal(perm)}
                    >
                      Edit Label
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
