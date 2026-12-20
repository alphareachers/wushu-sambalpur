import { useState } from "react";
import { Icon } from "../../../shared/components/ui/Icon";

export interface CredentialFieldsProps {
  idPrefix: string;
  password: string;
  confirmPassword: string;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
}

export default function CredentialFields({
  idPrefix,
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
}: CredentialFieldsProps) {
  const [showPass, setShowPass] = useState(false);

  const hasTypedConfirm = confirmPassword.length > 0;
  const passwordsMatch = Boolean(password) && password === confirmPassword;

  return (
    <>
      <div className="rbac-field">
        <label htmlFor={`${idPrefix}-password`}>Login Password</label>
        <div className="password-field-wrap">
          <input
            id={`${idPrefix}-password`}
            type={showPass ? "text" : "password"}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            autoComplete="new-password"
            placeholder="8+ chars (A-Z, a-z, 0-9, symbol)"
            required
          />
          <button
            type="button"
            className="password-eye-btn"
            aria-label={showPass ? "Hide password" : "Show password"}
            aria-pressed={showPass}
            onClick={() => setShowPass((v) => !v)}
          >
            <Icon kind={showPass ? "eyeOff" : "eye"} />
          </button>
        </div>
        <span className="muted">
          Requires 8+ characters including uppercase, lowercase, number, and symbol.
        </span>
      </div>

      <div className="rbac-field">
        <label htmlFor={`${idPrefix}-confirm-password`}>Confirm Password</label>
        <input
          id={`${idPrefix}-confirm-password`}
          type={showPass ? "text" : "password"}
          value={confirmPassword}
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
          autoComplete="new-password"
          placeholder="Re-enter the exact same password"
          required
        />
        {hasTypedConfirm && (
          <span className={passwordsMatch ? "form-valid" : "form-error form-field-error"}>
            {passwordsMatch ? "Passwords match." : "Passwords do not match yet."}
          </span>
        )}
      </div>
    </>
  );
}
