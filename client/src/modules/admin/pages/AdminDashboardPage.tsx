import { Link, useNavigate } from "react-router-dom";
import {
  getAdminOverview,
  getAuthContent,
  getCurrentUser,
  logoutUser,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { routePath } from "../../../shared/utils/routing";

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [content, user] = await Promise.all([getAuthContent(), getCurrentUser()]);
    const overview = user && hasPermission(user, "audit.view") ? await getAdminOverview() : null;
    return { content, user, overview };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, user, overview } = data;

  async function handleSignOut() {
    await logoutUser();
    navigate(routePath("login"));
  }

  if (!user) {
    return (
      <div className="narrow-container">
        <div className="glass-panel auth-session-card">
          <p className="section-label">{content.adminWorkspace.eyebrow}</p>
          <h2>{content.adminWorkspace.unauthenticatedTitle}</h2>
          <p className="contact-subtitle">{content.adminWorkspace.unauthenticatedBody}</p>
          <div className="auth-session-actions">
            <Link className="btn primary" to={routePath("login")}>
              {content.adminWorkspace.goToLoginLabel} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const permittedModules = content.modules.filter((mod) =>
    hasPermission(user, mod.requiredPermission),
  );

  return (
    <div className="admin-workspace">
      <div className="glass-panel admin-header-card">
        <div>
          <p className="section-label">{content.adminWorkspace.eyebrow}</p>
          <h2>{user.name}</h2>
          <p className="contact-subtitle">
            {user.email}
            {overview ? ` · Server DB: ${overview.dbState}` : ""}
          </p>
        </div>
        <div className="auth-session-actions">
          <button type="button" className="btn outline" onClick={handleSignOut}>
            {content.adminWorkspace.signOutLabel}
          </button>
        </div>
      </div>

      <section aria-labelledby="admin-modules-heading">
        <div className="admin-section-intro">
          <h2 id="admin-modules-heading">{content.adminWorkspace.modulesHeading}</h2>
          <p className="contact-subtitle">{content.adminWorkspace.subtitle}</p>
        </div>
        <div className="admin-module-grid">
          {permittedModules.map((mod) => (
            <article className="glass-card admin-module-card" key={mod.id}>
              <div className="portal-card-head">
                <span className="category-pill">{mod.requiredPermission}</span>
                <span className="status-pill">{mod.statusLabel}</span>
              </div>
              <h3>{mod.title}</h3>
              <p>{mod.description}</p>
              <Link className="text-link" to={routePath(mod.visitorTarget)}>
                {content.adminWorkspace.visitPageLabel} →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="glass-panel" aria-labelledby="admin-permissions-heading">
        <p className="section-label">SOP 5c</p>
        <h3 id="admin-permissions-heading">{content.adminWorkspace.permissionsHeading}</h3>
        <div className="permission-badge-list">
          {user.permissions.map((permission) => (
            <span className="status-pill" key={permission}>
              {permission}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
