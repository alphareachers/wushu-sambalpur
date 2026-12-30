import type { FormEvent } from "react";
import type { RbacRole } from "../../../types";
import CredentialFields from "./CredentialFields";

export interface AdminUserFormCardProps {
  formMode: "create" | "edit";
  editingEmail?: string;
  isEditingSelf: boolean;
  isActingSuperAdmin: boolean;
  actionError?: string | null;
  fullName: string;
  email: string;
  roleId: string;
  isActive: boolean;
  setupMode: "direct" | "invite";
  password: string;
  confirmPassword: string;
  roles: readonly RbacRole[];
  canAssignRole: boolean;
  canDeactivate: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onFullNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onRoleIdChange: (v: string) => void;
  onIsActiveChange: (v: boolean) => void;
  onSetupModeChange: (v: "direct" | "invite") => void;
  onPasswordChange: (v: string) => void;
  onConfirmPasswordChange: (v: string) => void;
}

export default function AdminUserFormCard(props: AdminUserFormCardProps) {
  const {
    formMode,
    editingEmail,
    isEditingSelf,
    isActingSuperAdmin,
    actionError,
    fullName,
    email,
    roleId,
    isActive,
    setupMode,
    password,
    confirmPassword,
    roles,
    canAssignRole,
    canDeactivate,
    saving,
    onClose,
    onSubmit,
    onFullNameChange,
    onEmailChange,
    onRoleIdChange,
    onIsActiveChange,
    onSetupModeChange,
    onPasswordChange,
    onConfirmPasswordChange,
  } = props;

  return (
    <form className="rbac-editor-card" onSubmit={onSubmit}>
      <div className="rbac-section-head">
        <h4>
          {formMode === "create"
            ? "Create or Invite Administrator"
            : `Edit Administrator: ${editingEmail}`}
        </h4>
        <button type="button" className="btn outline btn-sm" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="rbac-form-grid">
        <div className="rbac-field">
          <label htmlFor="admin-full-name">Full Name</label>
          <input
            id="admin-full-name"
            type="text"
            value={fullName}
            onChange={(e) => onFullNameChange(e.target.value)}
            required
          />
        </div>

        <div className="rbac-field">
          <label htmlFor="admin-email">Login Email</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            required
          />
        </div>

        <div className="rbac-field">
          <label htmlFor="admin-role">Assigned Role</label>
          <select
            id="admin-role"
            value={roleId}
            onChange={(e) => onRoleIdChange(e.target.value)}
            disabled={formMode === "edit" && (!canAssignRole || isEditingSelf)}
          >
            {roles
              .filter((r) => isActingSuperAdmin || !r.isSuperAdmin)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </div>

        <div className="rbac-field">
          <label htmlFor="admin-status">Account Status</label>
          <select
            id="admin-status"
            value={isActive ? "active" : "inactive"}
            onChange={(e) => onIsActiveChange(e.target.value === "active")}
            disabled={formMode === "edit" && (!canDeactivate || isEditingSelf)}
          >
            <option value="active">
              {formMode === "create"
                ? setupMode === "direct"
                  ? "Active (Immediate Sign-In)"
                  : "Active (Send Activation Link)"
                : "Active"}
            </option>
            <option value="inactive">Inactive / Suspended</option>
          </select>
        </div>

        {formMode === "create" && (
          <>
            <div className="rbac-field">
              <label htmlFor="admin-setup-mode">Credential Setup</label>
              <select
                id="admin-setup-mode"
                value={setupMode}
                onChange={(e) => onSetupModeChange(e.target.value as "direct" | "invite")}
              >
                <option value="direct">Set Password Now (Immediate Login)</option>
                <option value="invite">Send Activation Link via Email</option>
              </select>
            </div>

            {setupMode === "direct" && (
              <CredentialFields
                idPrefix="admin-user"
                password={password}
                confirmPassword={confirmPassword}
                onPasswordChange={onPasswordChange}
                onConfirmPasswordChange={onConfirmPasswordChange}
              />
            )}
          </>
        )}
      </div>

      {formMode === "create" && setupMode === "invite" && (
        <p className="muted">
          A single-use activation email link is sent via configured SMTP so the new admin sets their
          own password securely.
        </p>
      )}

      {actionError && (
        <p className="rbac-error-msg" role="alert">
          {actionError}
        </p>
      )}

      <div className="rbac-form-actions">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving
            ? "Saving…"
            : formMode === "create"
              ? setupMode === "direct"
                ? "Create Admin Account"
                : "Create & Send Invite"
              : "Save Changes"}
        </button>
        <button type="button" className="btn outline" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
