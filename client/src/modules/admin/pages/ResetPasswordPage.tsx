import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { acceptAdminInvite, resetPasswordWithToken } from "../../../services/authService";
import { Icon } from "../../../shared/components/ui/Icon";
import { notify } from "../../../shared/notifications/notify";
import { routePath } from "../../../shared/utils/routing";

export interface ResetPasswordPageProps {
  mode: "reset" | "activate";
}

export function ResetPasswordPage({ mode }: ResetPasswordPageProps) {
  const [params] = useSearchParams();
  const token = (params.get("token") || "").trim();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isActivate = mode === "activate";
  const useCodeMode = !isActivate && !token;
  const heading = isActivate ? "Activate Account" : "Reset Password";
  const subtitle = isActivate
    ? "Set your account password."
    : useCodeMode
      ? "Enter your email, recovery code, and new password."
      : "Choose a new password.";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isActivate && !token) {
      const msg = "Invalid or missing activation token in the link.";
      setError(msg);
      notify.error(msg);
      return;
    }
    if (useCodeMode && (!email.trim() || !/^\d{6}$/.test(code.trim()))) {
      const msg = "Please enter your registered email and 6-digit recovery code.";
      setError(msg);
      notify.error(msg);
      return;
    }
    if (newPassword !== confirmPassword) {
      const msg = "Password and confirmation do not match.";
      setError(msg);
      notify.error(msg);
      return;
    }
    setSubmitting(true);
    try {
      const result = isActivate
        ? await acceptAdminInvite({ token, newPassword, confirmPassword })
        : token
          ? await resetPasswordWithToken({ token, newPassword, confirmPassword })
          : await resetPasswordWithToken({
              email: email.trim(),
              code: code.trim(),
              newPassword,
              confirmPassword,
            });
      if (!result.ok) {
        setError(result.message);
        notify.error(result.message);
        return;
      }
      setSuccess(result.message);
      notify.success(result.message || "Password reset completed successfully.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-hero-head">
        <span className="login-context-pill">Account Security</span>
        <h2>{heading}</h2>
        <p>{subtitle}</p>
      </div>

      <section className="glass-panel login-card" aria-label={heading}>
        {success ? (
          <div className="auth-session-card">
            <output className="rbac-success-msg">{success}</output>
            <div className="auth-session-actions">
              <Link className="btn primary" to={routePath("login")}>
                Proceed to Sign In <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ) : (
          <form className="contact-form login-form" onSubmit={handleSubmit} noValidate>
            {isActivate && !token && (
              <p className="form-error" role="alert">
                No valid security token found in this link. Ask a Super Admin to resend your
                invitation.
              </p>
            )}

            {useCodeMode && (
              <>
                <div>
                  <label htmlFor="reset-code-email">Registered Email</label>
                  <input
                    id="reset-code-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. admin@sambalpurwushu.org"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="reset-recovery-code">6-Digit Recovery Code</label>
                  <input
                    id="reset-recovery-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit code from email"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="reset-new-password">New Password</label>
              <div className="password-field-wrap">
                <input
                  id="reset-new-password"
                  type={showPass ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Minimum 8 chars (A-Z, a-z, 0-9, symbol)"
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
            </div>

            <div>
              <label htmlFor="reset-confirm-password">Confirm Password</label>
              <input
                id="reset-confirm-password"
                type={showPass ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn primary login-submit-btn"
              disabled={submitting || (isActivate && !token)}
            >
              {submitting ? "Saving…" : isActivate ? "Activate Account →" : "Save New Password →"}
            </button>

            <div className="login-utility-row">
              <Link className="text-link" to={routePath("login")}>
                ← Back to Sign In
              </Link>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
