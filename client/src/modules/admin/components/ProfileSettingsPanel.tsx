import { useState, type FormEvent } from "react";
import { changePassword } from "../../../services/authService";
import { formatDate } from "../../../shared/utils/dates";
import type { AuthUser } from "../../../types";

export interface ProfileSettingsPanelProps {
  user: AuthUser;
  forceChangeOnly?: boolean;
  onRequireRelogin?: () => void;
  onUserUpdated: (updated: AuthUser) => void;
}

export default function ProfileSettingsPanel({
  user,
  forceChangeOnly = false,
  onRequireRelogin,
  onUserUpdated,
}: ProfileSettingsPanelProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    const result = await changePassword({ currentPassword, newPassword, confirmPassword });
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setSuccess(result.message);

    if (result.requiresRelogin && onRequireRelogin) {
      onRequireRelogin();
      return;
    }
    if (result.user) {
      onUserUpdated(result.user);
    }
  }

  return (
    <div className={forceChangeOnly ? "rbac-main-area" : "rbac-split-grid"}>
      {!forceChangeOnly && (
        <section className="glass-panel rbac-panel">
          <div className="rbac-section-head">
            <div>
              <h3>My Profile</h3>
              <p className="section-sub">Account details and assigned role.</p>
            </div>
            <span className="pill-badge">{user.roleName || "Administrator"}</span>
          </div>

          <dl className="rbac-profile-list">
            <div>
              <dt>Full Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Registered Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Assigned Role</dt>
              <dd>{user.roleName || "District Admin"}</dd>
            </div>
            <div>
              <dt>Account Created</dt>
              <dd>{user.createdAt ? formatDate(user.createdAt.slice(0, 10)) : "Configured"}</dd>
            </div>
            <div>
              <dt>Last Sign-In</dt>
              <dd>
                {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Current session"}
              </dd>
            </div>
            <div>
              <dt>Granted Permissions</dt>
              <dd>{user.permissions.length} capabilities</dd>
            </div>
          </dl>

          <div className="admin-permissions-pills">
            {user.permissions.map((perm) => (
              <span key={perm} className="tag-chip">
                {perm}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="glass-panel rbac-panel">
        <div className="rbac-section-head">
          <div>
            <h3>{forceChangeOnly ? "Change Your Password to Continue" : "Change Password"}</h3>
            <p className="section-sub">
              {forceChangeOnly
                ? "Set a new password and sign in again to continue."
                : "Update your password securely."}
            </p>
          </div>
          <button
            type="button"
            className="btn outline btn-sm"
            onClick={() => setShowPasswords((v) => !v)}
          >
            {showPasswords ? "Hide Passwords" : "Show Passwords"}
          </button>
        </div>

        <form className="contact-form" onSubmit={handleChangePassword} noValidate>
          <div className="rbac-field">
            <label htmlFor="profile-current-password">
              {forceChangeOnly ? "Initial Password Given by Admin" : "Current Password"}
            </label>
            <input
              id="profile-current-password"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <div className="rbac-field">
            <label htmlFor="profile-new-password">New Personal Password</label>
            <input
              id="profile-new-password"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="8+ chars: uppercase, lowercase, digit, symbol"
              required
            />
          </div>

          <div className="rbac-field">
            <label htmlFor="profile-confirm-password">Confirm New Password</label>
            <input
              id="profile-confirm-password"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <p className="rbac-error-msg" role="alert">
              {error}
            </p>
          )}
          {success && <output className="rbac-success-msg">{success}</output>}

          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving
                ? "Updating…"
                : forceChangeOnly
                  ? "Save Password & Continue to Login"
                  : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
