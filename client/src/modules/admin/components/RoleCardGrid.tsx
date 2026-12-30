import { formatDate } from "../../../shared/utils/dates";
import {
  formatRolePermissionSummary,
  groupPermissionsByModule,
} from "../../../shared/utils/permissionGroups";
import type { RbacRole } from "../../../types";

type RoleCardGridProps = {
  roles: RbacRole[];
  totalRegistry: number;
  canEdit: boolean;
  canDelete: boolean;
  onView: (role: RbacRole) => void;
  onEdit: (role: RbacRole) => void;
  onDelete: (role: RbacRole) => void;
};

export function RoleCardGrid({
  roles,
  totalRegistry,
  canEdit,
  canDelete,
  onView,
  onEdit,
  onDelete,
}: RoleCardGridProps) {
  return (
    <div className="rbac-roles-grid">
      {roles.map((role) => {
        const { label: permLabel, percent: pct } = formatRolePermissionSummary(
          role.permissions.length,
          totalRegistry,
        );
        const groups = groupPermissionsByModule(role.permissions);
        return (
          <article key={role.id} className="glass-card rbac-role-card">
            <div className="rbac-section-head">
              <div className="rbac-role-title-block">
                <h4>{role.name}</h4>
                <p className="section-sub">{role.description || "Custom association role."}</p>
              </div>
              <span className={`rbac-tag-chip${role.isSystemRole ? " rbac-system-chip" : ""}`}>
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
                <strong>{permLabel}</strong>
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
                <span key={grp.key} className="rbac-tag-chip">
                  {grp.label} ({grp.items.length})
                </span>
              ))}
              {groups.length > 5 && (
                <span className="rbac-tag-chip">+{groups.length - 5} more modules</span>
              )}
            </div>

            <div className="rbac-actions-cell">
              <button type="button" className="btn outline btn-sm" onClick={() => onView(role)}>
                View Permissions
              </button>
              {canEdit && (
                <button type="button" className="btn outline btn-sm" onClick={() => onEdit(role)}>
                  Edit Role
                </button>
              )}
              {canDelete && !role.isSystemRole && (
                <button
                  type="button"
                  className="btn outline btn-sm rbac-danger-btn"
                  onClick={() => onDelete(role)}
                >
                  Delete
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
