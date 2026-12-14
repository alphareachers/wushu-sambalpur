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
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, currentUser } = data;
  const activePortal =
    content.portals.find((portal) => portal.key === selectedPortal) ?? content.portals[0];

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
      <div className="narrow-container">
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
    <div className="auth-layout">
      <section className="glass-panel" aria-labelledby="login-portal-heading">
        <p className="section-label">{content.loginPage.portalSectionLabel}</p>
        <h2 id="login-portal-heading">{content.loginPage.portalHeading}</h2>
        <p className="contact-subtitle">{content.loginPage.portalSubtitle}</p>

        <div className="portal-grid">
          {content.portals.map((portal) => {
            const isSelected = portal.key === activePortal.key;
            return (
              <button
                key={portal.id}
                type="button"
                className={`portal-card${isSelected ? " is-selected" : ""}${portal.enabled ? "" : " is-disabled-portal"}`}
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedPortal(portal.key);
                  setFormError("");
                }}
              >
                <div className="portal-card-head">
                  <strong>{portal.title}</strong>
                  <span className={`portal-badge${portal.enabled ? " is-active" : ""}`}>
                    {portal.badge}
                  </span>
                </div>
                <p>{portal.subtitle}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="glass-panel auth-form-panel" aria-labelledby="login-form-heading">
        <p className="section-label">{activePortal.badge}</p>
        <h2 id="login-form-heading">
          {activePortal.enabled ? content.loginPage.formHeading : activePortal.title}
        </h2>
        <p className="contact-subtitle">
          {activePortal.enabled ? content.loginPage.formSubtitle : activePortal.unavailableNote}
        </p>

        {activePortal.enabled ? (
          <form className="contact-form auth-form" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="admin-login-email">{content.loginPage.emailLabel} *</label>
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
              <label htmlFor="admin-login-password">{content.loginPage.passwordLabel} *</label>
              <div className="password-input-row">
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
                  className="btn outline password-toggle-btn"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>
            {formError && (
              <p role="alert" className="form-error">
                {formError}
              </p>
            )}
            <button className="btn primary" type="submit" disabled={submitting}>
              {submitting ? content.loginPage.submittingLabel : content.loginPage.submitLabel}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </form>
        ) : (
          <div className="portal-locked-note">
            <p>{activePortal.unavailableNote}</p>
            <button
              type="button"
              className="btn outline"
              onClick={() => setSelectedPortal("districtAdmin")}
            >
              Switch to District Admin Login
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
