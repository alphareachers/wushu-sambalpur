import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  getAdminOverview,
  getAdminSectionConfig,
  getAuthContent,
  getCurrentUser,
  logoutUser,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { hasPermission } from "../../../shared/permissions/permissions";
import { nextFilterSearchParams, routePath } from "../../../shared/utils/routing";
import { AdminSectionManager } from "../components/AdminSectionManager";

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, loading, error, retry } = useAsyncData(async () => {
    const [content, user, sectionConfig] = await Promise.all([
      getAuthContent(),
      getCurrentUser(),
      getAdminSectionConfig(),
    ]);
    const overview = user && hasPermission(user, "audit.view") ? await getAdminOverview() : null;
    return { content, user, sectionConfig, overview };
  });

  if (loading || error || !data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, user, sectionConfig, overview } = data;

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

  const permittedSchemas = sectionConfig.schemas.filter((schema) =>
    hasPermission(user, schema.viewPermission),
  );
  const requestedSection = searchParams.get("section") ?? "";
  const activeSchema = permittedSchemas.find((s) => s.key === requestedSection);
  const permittedModules = content.modules.filter((mod) =>
    hasPermission(user, mod.requiredPermission),
  );

  function selectSection(key: string | null) {
    setSearchParams((prev) => nextFilterSearchParams(prev, { section: key }));
  }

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

      <div className="admin-tabs" aria-label="Manage website sections">
        <button
          type="button"
          className={`admin-tab-btn${!activeSchema ? " is-active" : ""}`}
          aria-pressed={!activeSchema}
          onClick={() => selectSection(null)}
        >
          Overview
        </button>
        {permittedSchemas.map((schema) => {
          const isActive = activeSchema?.key === schema.key;
          return (
            <button
              key={schema.key}
              type="button"
              className={`admin-tab-btn${isActive ? " is-active" : ""}`}
              aria-pressed={isActive}
              onClick={() => selectSection(schema.key)}
            >
              {schema.label}
            </button>
          );
        })}
      </div>

      {activeSchema ? (
        <AdminSectionManager
          user={user}
          schema={activeSchema}
          imagePresets={sectionConfig.imagePresets}
        />
      ) : (
        <>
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
                  <div className="auth-session-actions">
                    {mod.sectionKey && (
                      <button
                        type="button"
                        className="btn primary"
                        onClick={() => selectSection(mod.sectionKey ?? null)}
                      >
                        Manage {mod.title.split(" ")[0]} →
                      </button>
                    )}
                    <Link className="text-link" to={routePath(mod.visitorTarget)}>
                      {content.adminWorkspace.visitPageLabel} ↗
                    </Link>
                  </div>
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
        </>
      )}
    </div>
  );
}
