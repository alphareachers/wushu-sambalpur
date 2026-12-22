import { useState, type FormEvent } from "react";
import {
  createRole,
  deleteRole,
  listRegistryPermissions,
  listRoles,
  updateRole,
} from "../../../services/rbacService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { formatDate } from "../../../shared/utils/dates";
import { groupPermissionsByModule } from "../../../shared/utils/permissionGroups";
import type { AuthUser, Permission, RbacRole } from "../../../types";
import CredentialFields from "./CredentialFields";
import PermissionPickerGrid from "./PermissionPickerGrid";

export interface RoleManagerPanelProps {
  user: AuthUser;
  onRbacChanged: () => Promise<void>;
}

export default function RoleManagerPanel({ user, onRbacChanged }: RoleManagerPanelProps) {
  const {
    data,
    loading,
    error: loadError,
    retry,
  } = useAsyncData(async () => {
    const [roles, permData] = await Promise.all([listRoles(), listRegistryPermissions()]);
    return { roles, categories: permData.categories, registry: permData.items };
  });

  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [mode, setMode] = useState<"closed" | "create" | "edit" | "view">("closed");
  const [activeRole, setActiveRole] = useState<RbacRole | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDesc, setRoleDesc] = useState("");
  const [selectedPerms, setSelectedPerms] = useState<Permission[]>([]);
  const [loginName, setLoginName] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginConfirmPassword, setLoginConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteRole, setConfirmDeleteRole] = useState<RbacRole | null>(null);

  const canCreate = hasPermission(user, "roles.create");
  const canEdit = hasPermission(user, "roles.edit");
  const canDelete = hasPermission(user, "roles.delete");

  function openCreate() {
    setActiveRole(null);
    setRoleName("");
    setRoleDesc("");
    setSelectedPerms(["dashboard.view"]);
    setLoginName("");
    setLoginEmail("");
    setLoginPassword("");
    setLoginConfirmPassword("");
    setMode("create");
    setActionError(null);
    setNotice(null);
  }

  function openRoleModal(role: RbacRole, targetMode: "edit" | "view") {
    setActiveRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description);
    setSelectedPerms([...role.permissions]);
    setMode(targetMode);
    setActionError(null);
    setNotice(null);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    setSaving(true);
    try {
      if (mode === "create") {
        if (loginName.trim().length < 2) {
          setActionError("Assigned person's full name must be at least 2 characters.");
          return;
        }
        if (!loginEmail.trim()) {
          setActionError("Assigned person's email address is required.");
          return;
        }
        if (loginPassword !== loginConfirmPassword) {
          setActionError("Initial password and confirmation do not match.");
          return;
        }
        const created = await createRole({
          name: roleName.trim(),
          description: roleDesc.trim(),
          permissions: selectedPerms,
          initialAdmin: {
            name: loginName.trim(),
            email: loginEmail.trim(),
            password: loginPassword,
            confirmPassword: loginConfirmPassword,
          },
        });
        setNotice(
          `Created role "${created.item.name}" and login account for ${created.createdAdmin?.email ?? loginEmail.trim()}. They must change this initial password before accessing their dashboard.`,
        );
      } else if (mode === "edit" && activeRole) {
        const updated = await updateRole(activeRole.id, {
          name: activeRole.isSystemRole ? undefined : roleName.trim(),
          description: roleDesc.trim(),
          permissions: selectedPerms,
        });
        setNotice(`Updated "${updated.name}" and propagated permissions to assigned admins.`);
      }
      setMode("closed");
      retry();
      await onRbacChanged();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save role.");
    } finally {
      setSaving(false);
    }
  }

  function requestDelete(role: RbacRole) {
    setActionError(null);
    setNotice(null);
    if (role.assignedCount > 0) {
      setConfirmDeleteRole(null);
      setActionError(
        `Cannot delete role "${role.name}" while ${role.assignedCount} admin account(s) are assigned to it. Open Admin Management to reassign or delete those accounts first.`,
      );
      return;
    }
    setConfirmDeleteRole(role);
  }

  async function confirmDelete() {
    if (!confirmDeleteRole) return;
    const role = confirmDeleteRole;
    setActionError(null);
    setNotice(null);
    try {
      await deleteRole(role.id);
      setConfirmDeleteRole(null);
      setNotice(`Deleted role "${role.name}".`);
      retry();
      await onRbacChanged();
    } catch (err) {
      setConfirmDeleteRole(null);
      setActionError(err instanceof Error ? err.message : "Failed to delete role.");
    }
  }

  if (loading || loadError || !data) {
    return <AsyncStatus loading={loading} error={loadError} onRetry={retry} />;
  }

  return (
    <section className="glass-panel rbac-panel">
      <div className="rbac-section-head">
        <div>
          <h3>Role Management</h3>
          <p className="section-sub">Manage custom roles and permissions.</p>
        </div>
        {canCreate && (
          <button type="button" className="btn primary" onClick={openCreate}>
            + Create Role
          </button>
        )}
      </div>

      {mode === "closed" && actionError && (
        <p className="rbac-error-msg" role="alert">
          {actionError}
        </p>
      )}
      {notice && <output className="rbac-success-msg">{notice}</output>}
      {confirmDeleteRole && (
        <div className="rbac-editor-card">
          <p className="rbac-error-msg" role="alert">
            Delete role "{confirmDeleteRole.name}" permanently? This action cannot be undone.
          </p>
          <div className="form-actions">
            <button type="button" className="btn primary" onClick={() => void confirmDelete()}>
              Confirm Delete
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={() => setConfirmDeleteRole(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {mode !== "closed" && (
        <form className="rbac-editor-card" onSubmit={handleSave}>
          <div className="rbac-section-head">
            <h4>
              {mode === "create"
                ? "Create New Custom Role"
                : mode === "edit"
                  ? `Edit Role: ${activeRole?.name}`
                  : `Inspect Role: ${activeRole?.name}`}
            </h4>
            <button type="button" className="btn outline btn-sm" onClick={() => setMode("closed")}>
              Close
            </button>
          </div>

          <div className="rbac-form-grid">
            <div className="rbac-field">
              <label htmlFor="rbac-role-name">Role Name</label>
              <input
                id="rbac-role-name"
                type="text"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                disabled={mode === "view" || Boolean(activeRole?.isSystemRole)}
                placeholder="e.g. Content Manager, Event Manager"
                required
              />
            </div>

            <div className="rbac-field">
              <label htmlFor="rbac-role-desc">Role Description</label>
              <input
                id="rbac-role-desc"
                type="text"
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
                disabled={mode === "view"}
                placeholder="Summary of responsibilities for this role"
              />
            </div>
          </div>

          <PermissionPickerGrid
            categories={data.categories}
            permissions={data.registry}
            selected={selectedPerms}
            disabled={mode === "view" || Boolean(activeRole?.isSuperAdmin)}
            onChange={setSelectedPerms}
          />

          {mode === "create" && (
            <div className="rbac-editor-card">
              <p className="rbac-nav-heading">Assigned User Login Credentials</p>
              <div className="rbac-form-grid">
                <div className="rbac-field">
                  <label htmlFor="role-init-name">Assigned Person Name</label>
                  <input
                    id="role-init-name"
                    type="text"
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    placeholder="e.g. Riya Mohanty"
                    required
                  />
                </div>
                <div className="rbac-field">
                  <label htmlFor="role-init-email">Unique Login Email</label>
                  <input
                    id="role-init-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="e.g. events@sambalpurwushu.org"
                    required
                  />
                </div>
                <CredentialFields
                  idPrefix="role-init"
                  password={loginPassword}
                  confirmPassword={loginConfirmPassword}
                  onPasswordChange={setLoginPassword}
                  onConfirmPasswordChange={setLoginConfirmPassword}
                />
              </div>
            </div>
          )}

          {activeRole?.isSuperAdmin && (
            <p className="muted">Protected Super Admin permissions cannot be reduced.</p>
          )}

          {actionError && (
            <p className="rbac-error-msg" role="alert">
              {actionError}
            </p>
          )}

          {mode !== "view" && (
            <div className="form-actions">
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? "Saving…" : mode === "create" ? "Save Role" : "Save Changes"}
              </button>
              <button type="button" className="btn outline" onClick={() => setMode("closed")}>
                Cancel
              </button>
            </div>
          )}
        </form>
      )}

      <div className="rbac-roles-grid">
        {data.roles.map((role) => {
          const totalRegistry = Math.max(1, data.registry.length);
          const pct = Math.round((role.permissions.length / totalRegistry) * 100);
          const groups = groupPermissionsByModule(role.permissions);
          return (
            <article key={role.id} className="glass-card rbac-role-card">
              <div className="rbac-section-head">
                <div className="rbac-role-title-block">
                  <h4>{role.name}</h4>
                  <p className="section-sub">{role.description || "Custom association role."}</p>
                </div>
                <span className={`tag-chip${role.isSystemRole ? " rbac-system-chip" : ""}`}>
                  {role.isSuperAdmin ? "IT Platform" : role.isSystemRole ? "System" : "Custom"}
                </span>
              </div>

              <div className="rbac-role-metrics">
                <div>
                  <span>Admins</span>
                  <strong>{role.assignedCount}</strong>
                </div>
                <div>
                  <span>Permissions</span>
                  <strong>
                    {role.permissions.length}/{data.registry.length}
                  </strong>
                </div>
                <div>
                  <span>Modules</span>
                  <strong>{groups.length}</strong>
                </div>
                <div>
                  <span>Created</span>
                  <strong>{role.createdAt ? formatDate(role.createdAt.slice(0, 10)) : "—"}</strong>
                </div>
              </div>

              <div className="dash-kpi-meter" aria-hidden="true">
                <span style={{ width: `${pct}%` }} />
              </div>

              <div className="admin-permissions-pills">
                {groups.slice(0, 5).map((grp) => (
                  <span key={grp.key} className="tag-chip">
                    {grp.label} ({grp.items.length})
                  </span>
                ))}
                {groups.length > 5 && (
                  <span className="tag-chip">+{groups.length - 5} more modules</span>
                )}
              </div>

              <div className="rbac-actions-cell">
                <button
                  type="button"
                  className="btn outline btn-sm"
                  onClick={() => openRoleModal(role, "view")}
                >
                  View Permissions
                </button>
                {canEdit && (
                  <button
                    type="button"
                    className="btn outline btn-sm"
                    onClick={() => openRoleModal(role, "edit")}
                  >
                    Edit Role
                  </button>
                )}
                {canDelete && !role.isSystemRole && (
                  <button
                    type="button"
                    className="btn outline btn-sm rbac-danger-btn"
                    onClick={() => requestDelete(role)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
