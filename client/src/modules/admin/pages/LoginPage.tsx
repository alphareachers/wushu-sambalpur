import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  getAuthContent,
  getCurrentUser,
  getGoogleAuthConfig,
  loginWithPassword,
  logoutUser,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../shared/components/ui/Icon";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { notify } from "../../../shared/notifications/notify";
import { routePath } from "../../../shared/utils/routing";
import { ForgotPasswordPanel } from "../components/ForgotPasswordPanel";
import { GoogleSignInButton } from "../components/GoogleSignInButton";

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const passwordUpdatedNotice =
    searchParams.get("passwordUpdated") === "1"
      ? "Your personal password is saved. Please sign in with your new password to access your dashboard."
      : "";
  const idleExpiredNotice =
    searchParams.get("expired") === "1"
      ? "Your session signed out automatically after 30 minutes of inactivity. Please sign in again."
      : "";
  const isPasswordUpdated = searchParams.get("passwordUpdated") === "1";
  const isSessionExpired = searchParams.get("expired") === "1";

  useEffect(() => {
    if (isSessionExpired) {
      notify.warning("Your session has expired. Please log in again.", {
        id: "session-expired",
      });
    } else if (isPasswordUpdated) {
      notify.success("Password updated. Please sign in with your new password.", {
        id: "password-updated",
      });
    }
  }, [isPasswordUpdated, isSessionExpired]);
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [content, currentUser, googleConfig] = await Promise.all([
      getAuthContent(),
      getCurrentUser(),
      getGoogleAuthConfig(),
    ]);
    return { content, currentUser, googleConfig };
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotForm, setShowForgotForm] = useState(false);
  const [resetDoneNotice, setResetDoneNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, currentUser, googleConfig } = data;
  const activeNotice = resetDoneNotice || passwordUpdatedNotice || idleExpiredNotice;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const result = await loginWithPassword({ email, password });
      if (!result.ok) {
        setFormError(result.message);
        notify.error(result.message);
        return;
      }
      notify.success("Login successful! Welcome back.");
      navigate(routePath("admin"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    await logoutUser();
    notify.success("You have been logged out successfully.");
    retry();
  }

  if (currentUser) {
    return (
      <div className="login-shell">
        <div className="glass-panel auth-session-card">
          <p className="section-label">{content.adminWorkspace.eyebrow}</p>
          <h2>{content.loginPage.alreadySignedInTitle}</h2>
          <p className="contact-subtitle">
            {currentUser.name} ({currentUser.email})
          </p>
          <div className="auth-session-actions">
            <Link className="btn primary" to={routePath("admin")}>
              {content.loginPage.openWorkspaceLabel} <span aria-hidden="true">→</span>
            </Link>
            <button type="button" className="btn outline" onClick={handleSignOut}>
              {content.loginPage.signOutLabel}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="login-shell">
      <section className="glass-panel login-card" aria-label="Account sign in">
        {activeNotice && !showForgotForm && (
          <output className="rbac-success-msg">{activeNotice}</output>
        )}

        {showForgotForm ? (
          <ForgotPasswordPanel
            initialEmail={email}
            emailLabel={content.loginPage.emailLabel}
            emailPlaceholder={content.loginPage.emailPlaceholder}
            forgotPasswordHelp={content.loginPage.forgotPasswordHelp}
            onCancel={() => setShowForgotForm(false)}
            onPasswordResetDone={(nextEmail, message) => {
              setEmail(nextEmail);
              setPassword("");
              setResetDoneNotice(message);
              setShowForgotForm(false);
            }}
          />
        ) : (
          <form className="contact-form login-form" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="admin-login-email">{content.loginPage.emailLabel}</label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={content.loginPage.emailPlaceholder}
                required
              />
            </div>

            <div>
              <label htmlFor="admin-login-password">{content.loginPage.passwordLabel}</label>
              <div className="password-field-wrap">
                <input
                  id="admin-login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={content.loginPage.passwordPlaceholder}
                  required
                />
                <button
                  type="button"
                  className="password-eye-btn"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <Icon kind={showPassword ? "eyeOff" : "eye"} />
                </button>
              </div>
            </div>

            <div className="login-utility-row">
              <button
                type="button"
                className="forgot-link-btn"
                onClick={() => {
                  setResetDoneNotice("");
                  setShowForgotForm(true);
                }}
              >
                {content.loginPage.forgotPasswordLabel}
              </button>
            </div>

            {formError && (
              <p role="alert" className="form-error">
                {formError}
              </p>
            )}

            <button className="btn primary login-submit-btn" type="submit" disabled={submitting}>
              {submitting ? content.loginPage.submittingLabel : content.loginPage.submitLabel}{" "}
              <span aria-hidden="true">→</span>
            </button>

            {googleConfig.enabled && (
              <GoogleSignInButton
                clientId={googleConfig.clientId}
                disabled={submitting}
                onSuccess={() => {
                  notify.success("Login successful! Welcome back.");
                  navigate(routePath("admin"));
                }}
                onError={(msg) => {
                  setFormError(msg);
                  if (msg) notify.error(msg);
                }}
              />
            )}
          </form>
        )}
      </section>
    </div>
  );
}
