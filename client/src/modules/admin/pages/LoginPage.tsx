import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  forgotPassword,
  getAuthContent,
  getCurrentUser,
  getGoogleAuthConfig,
  loginWithPassword,
  logoutUser,
  resetPasswordWithToken,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../shared/components/ui/Icon";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { routePath } from "../../../shared/utils/routing";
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
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [showForgotForm, setShowForgotForm] = useState(false);
  const [forgotStep, setForgotStep] = useState<"request" | "verify">("request");
  const [forgotEmail, setForgotEmail] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [resetNewPass, setResetNewPass] = useState("");
  const [resetConfirmPass, setResetConfirmPass] = useState("");
  const [showResetPass, setShowResetPass] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotSubmitting, setForgotSubmitting] = useState(false);
  const [resetDoneNotice, setResetDoneNotice] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, currentUser, googleConfig } = data;
  const activeNotice = resetDoneNotice || passwordUpdatedNotice || idleExpiredNotice;

  function closeForgotFlow() {
    setShowForgotForm(false);
    setForgotStep("request");
    setForgotError("");
    setForgotMessage("");
    setRecoveryCode("");
    setResetNewPass("");
    setResetConfirmPass("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const result = await loginWithPassword({
        email,
        password,
        rememberMe,
      });
      if (!result.ok) {
        setFormError(result.message);
        return;
      }
      navigate(routePath("admin"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    const targetEmail = (forgotEmail || email).trim();
    setForgotSubmitting(true);
    setForgotError("");
    setForgotMessage("");
    try {
      const res = await forgotPassword(targetEmail);
      if (!res.ok) {
        setForgotError(res.message);
        return;
      }
      setForgotEmail(targetEmail);
      setForgotMessage(res.message);
      setForgotStep("verify");
    } finally {
      setForgotSubmitting(false);
    }
  }

  async function handleVerifyCodeSubmit(e: FormEvent) {
    e.preventDefault();
    setForgotError("");
    if (resetNewPass !== resetConfirmPass) {
      setForgotError("New password and confirmation do not match.");
      return;
    }
    setForgotSubmitting(true);
    try {
      const res = await resetPasswordWithToken({
        email: forgotEmail.trim(),
        code: recoveryCode.trim(),
        newPassword: resetNewPass,
        confirmPassword: resetConfirmPass,
      });
      if (!res.ok) {
        setForgotError(res.message);
        return;
      }
      setEmail(forgotEmail.trim());
      setPassword("");
      setResetDoneNotice(res.message);
      closeForgotFlow();
    } finally {
      setForgotSubmitting(false);
    }
  }

  async function handleSignOut() {
    await logoutUser();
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

        {showForgotForm && forgotStep === "request" ? (
          <form className="contact-form login-form" onSubmit={handleForgotSubmit} noValidate>
            <p className="login-forgot-note">{content.loginPage.forgotPasswordHelp}</p>
            <div>
              <label htmlFor="forgot-admin-email">{content.loginPage.emailLabel}</label>
              <input
                id="forgot-admin-email"
                type="email"
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder={content.loginPage.emailPlaceholder}
                required
              />
            </div>
            {forgotError && (
              <p role="alert" className="form-error">
                {forgotError}
              </p>
            )}
            <button
              className="btn primary login-submit-btn"
              type="submit"
              disabled={forgotSubmitting}
            >
              {forgotSubmitting ? "Sending Recovery Code…" : "Send Recovery Code →"}
            </button>
            <div className="login-utility-row">
              <button
                type="button"
                className="forgot-link-btn"
                onClick={() => {
                  setForgotStep("verify");
                  setForgotError("");
                }}
              >
                Already have a code?
              </button>
              <button type="button" className="forgot-link-btn" onClick={closeForgotFlow}>
                ← Back to Sign In
              </button>
            </div>
          </form>
        ) : showForgotForm && forgotStep === "verify" ? (
          <form className="contact-form login-form" onSubmit={handleVerifyCodeSubmit} noValidate>
            {forgotMessage && <output className="rbac-success-msg">{forgotMessage}</output>}
            <div>
              <label htmlFor="forgot-verify-email">Registered Email</label>
              <input
                id="forgot-verify-email"
                type="email"
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="forgot-recovery-code">6-Digit Recovery Code</label>
              <input
                id="forgot-recovery-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                value={recoveryCode}
                onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Enter 6-digit code from email"
                required
              />
            </div>
            <div>
              <label htmlFor="forgot-new-password">New Password</label>
              <div className="password-field-wrap">
                <input
                  id="forgot-new-password"
                  type={showResetPass ? "text" : "password"}
                  autoComplete="new-password"
                  value={resetNewPass}
                  onChange={(e) => setResetNewPass(e.target.value)}
                  placeholder="Min 8 chars (A-Z, a-z, 0-9, symbol)"
                  required
                />
                <button
                  type="button"
                  className="password-eye-btn"
                  aria-label={showResetPass ? "Hide password" : "Show password"}
                  aria-pressed={showResetPass}
                  onClick={() => setShowResetPass((v) => !v)}
                >
                  <Icon kind={showResetPass ? "eyeOff" : "eye"} />
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="forgot-confirm-password">Confirm New Password</label>
              <input
                id="forgot-confirm-password"
                type={showResetPass ? "text" : "password"}
                autoComplete="new-password"
                value={resetConfirmPass}
                onChange={(e) => setResetConfirmPass(e.target.value)}
                required
              />
            </div>
            {forgotError && (
              <p role="alert" className="form-error">
                {forgotError}
              </p>
            )}
            <button
              className="btn primary login-submit-btn"
              type="submit"
              disabled={forgotSubmitting}
            >
              {forgotSubmitting ? "Resetting Password…" : "Reset Password →"}
            </button>
            <div className="login-utility-row">
              <button
                type="button"
                className="forgot-link-btn"
                onClick={() => {
                  setForgotStep("request");
                  setForgotError("");
                }}
              >
                Resend Recovery Code
              </button>
              <button type="button" className="forgot-link-btn" onClick={closeForgotFlow}>
                ← Back to Sign In
              </button>
            </div>
          </form>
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
              <label className="remember-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>{content.loginPage.rememberMeLabel}</span>
              </label>
              <button
                type="button"
                className="forgot-link-btn"
                onClick={() => {
                  setForgotEmail(email);
                  setResetDoneNotice("");
                  setShowForgotForm(true);
                  setForgotStep("request");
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
                rememberMe={rememberMe}
                disabled={submitting}
                onSuccess={() => navigate(routePath("admin"))}
                onError={(msg) => setFormError(msg)}
              />
            )}
          </form>
        )}
      </section>
    </div>
  );
}
