import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  getAuthContent,
  getCurrentUser,
  loginWithPassword,
  logoutUser,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../shared/components/ui/Icon";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { routePath } from "../../../shared/utils/routing";
import type { LoginPortalKey } from "../../../types";

export function LoginPage() {
  const navigate = useNavigate();
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [content, currentUser] = await Promise.all([getAuthContent(), getCurrentUser()]);
    return { content, currentUser };
  });

  const [selectedPortal, setSelectedPortal] = useState<LoginPortalKey>("districtAdmin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, currentUser } = data;
  const activePortal =
    content.portals.find((portal) => portal.key === selectedPortal) ?? content.portals[2];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activePortal?.enabled) return;
    setSubmitting(true);
    setFormError("");
    try {
      const result = await loginWithPassword({
        portal: activePortal.key,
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
      <div className="login-hero-head">
        <span className="login-context-pill">{content.loginPage.portalPill}</span>
        <h2>{content.loginPage.portalHeading}</h2>
        <p>{content.loginPage.portalSubtitle}</p>
      </div>

      <section className="glass-panel login-card" aria-label="Account sign in">
        <fieldset className="portal-segmented-bar">
          <legend className="sr-only">Select portal role</legend>
          {content.portals.map((portal) => {
            const isSelected = portal.key === activePortal.key;
            return (
              <button
                key={portal.id}
                type="button"
                className={`portal-segment${isSelected ? " is-selected" : ""}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedPortal(portal.key);
                  setFormError("");
                  setShowForgotHelp(false);
                }}
              >
                {portal.title}
              </button>
            );
          })}
        </fieldset>

        {activePortal.enabled ? (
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
                aria-expanded={showForgotHelp}
                onClick={() => setShowForgotHelp((prev) => !prev)}
              >
                {content.loginPage.forgotPasswordLabel}
              </button>
            </div>

            {showForgotHelp && (
              <p className="login-forgot-note">{content.loginPage.forgotPasswordHelp}</p>
            )}

            {formError && (
              <p role="alert" className="form-error">
                {formError}
              </p>
            )}

            <button className="btn primary login-submit-btn" type="submit" disabled={submitting}>
              {submitting ? content.loginPage.submittingLabel : content.loginPage.submitLabel}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        ) : (
          <div className="portal-locked-note">
            <span className="portal-badge">{activePortal.badge}</span>
            <p>{activePortal.unavailableNote}</p>
            <button
              type="button"
              className="btn primary login-submit-btn"
              onClick={() => setSelectedPortal("districtAdmin")}
            >
              {content.loginPage.switchToAdminLabel} <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
