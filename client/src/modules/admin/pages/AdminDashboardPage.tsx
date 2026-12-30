import { useState } from "react";
import { Link, useNavigate, useOutletContext, useSearchParams } from "react-router-dom";
import {
  getAdminOverview,
  getAdminSectionConfig,
  getAuthContent,
  getCurrentUser,
  logoutUser,
} from "../../../services/authService";
import { AsyncStatus } from "../../../shared/components/ui/AsyncStatus";
import { Icon } from "../../../shared/components/ui/Icon";
import { useAsyncData } from "../../../shared/hooks/useAsyncData";
import { useIdleLogout } from "../../../shared/hooks/useIdleLogout";
import { notify } from "../../../shared/notifications/notify";
import { hasPermission } from "../../../shared/permissions/permissions";
import { nextFilterSearchParams, routePath } from "../../../shared/utils/routing";
import type { AdminPanelKey } from "../../../types";
import AdminEnquiriesPanel from "../components/AdminEnquiriesPanel";
import AdminOverviewPanel from "../components/AdminOverviewPanel";
import { AdminSectionManager } from "../components/AdminSectionManager";
import AdminUsersPanel from "../components/AdminUsersPanel";
import AuditLogsPanel from "../components/AuditLogsPanel";
import PermissionMatrixPanel from "../components/PermissionMatrixPanel";
import ProfileSettingsPanel from "../components/ProfileSettingsPanel";
import RoleManagerPanel from "../components/RoleManagerPanel";
import SiteSettingsPanel from "../components/SiteSettingsPanel";

type LayoutOutletContext = { dark?: boolean; onToggleDark?: () => void } | undefined;

const RBAC_PANELS: {
  key: AdminPanelKey;
  label: string;
  perm: Parameters<typeof hasPermission>[1];
}[] = [
  { key: "profile", label: "My Profile & Password", perm: "dashboard.view" },
  { key: "admins", label: "Admin Management", perm: "admins.view" },
  { key: "roles", label: "Role Management", perm: "roles.view" },
  { key: "permissions", label: "Permission Management", perm: "permissions.view" },
  { key: "audit", label: "Activity Logs", perm: "audit.view" },
  { key: "settings", label: "Website Settings", perm: "settings.view" },
  { key: "enquiries", label: "Enquiries", perm: "enquiries.view" },
];

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext<LayoutOutletContext>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  const { data, loading, error, retry } = useAsyncData(
    async () => {
      const [content, user] = await Promise.all([getAuthContent(), getCurrentUser()]);
      if (!user || user.mustChangePassword) {
        return { content, user, sectionConfig: null, overview: null };
      }
      const canOverview =
        hasPermission(user, "dashboard.view") || hasPermission(user, "audit.view");
      const [sectionConfig, overview] = await Promise.all([
        getAdminSectionConfig(),
        canOverview ? getAdminOverview() : Promise.resolve(null),
      ]);
      return { content, user, sectionConfig, overview };
    },
    [],
    { keepPrevious: true },
  );

  useIdleLogout({
    enabled: Boolean(data?.user),
    onActivityPing: async () => {
      const liveUser = await getCurrentUser();
      if (!liveUser) {
        notify.warning("Your session has expired. Please log in again.", {
          id: "session-expired",
        });
        navigate(`${routePath("login")}?expired=1`);
      }
    },
    onTimeout: async () => {
      await logoutUser();
      notify.warning("Your session has expired. Please log in again.", {
        id: "session-expired",
      });
      navigate(`${routePath("login")}?expired=1`);
    },
  });

  if (!data) {
    return <AsyncStatus loading={loading} error={error} onRetry={retry} />;
  }

  const { content, user, sectionConfig, overview } = data;

  async function handleSignOut() {
    await logoutUser();
    notify.success("You have been logged out successfully.");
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

  async function refreshSessionState() {
    retry();
  }

  if (user.mustChangePassword) {
    return (
      <div className="admin-workspace rbac-shell-layout">
        <header className="glass-panel admin-header-card">
          <div className="admin-header-identity">
            <div className="admin-header-title-row">
              <h2>{user.name}</h2>
              <span className="rbac-pill-badge">
                {user.roleName || content.adminWorkspace.eyebrow}
              </span>
            </div>
            <p className="contact-subtitle">{user.email}</p>
          </div>
          <div className="auth-session-actions">
            {outletCtx?.onToggleDark && (
              <button
                type="button"
                className="btn outline btn-icon"
                aria-label={outletCtx.dark ? "Switch to light mode" : "Switch to dark mode"}
                onClick={outletCtx.onToggleDark}
              >
                <Icon kind={outletCtx.dark ? "sun" : "moon"} />
              </button>
            )}
            <button type="button" className="btn outline btn-sm" onClick={handleSignOut}>
              {content.adminWorkspace.signOutLabel}
            </button>
          </div>
        </header>
        <ProfileSettingsPanel
          user={user}
          forceChangeOnly
          onRequireRelogin={() => navigate(`${routePath("login")}?passwordUpdated=1`)}
          onUserUpdated={() => void refreshSessionState()}
        />
      </div>
    );
  }

  const permittedSchemas = (sectionConfig?.schemas ?? []).filter((schema) =>
    hasPermission(user, schema.viewPermission),
  );
  const permittedPanels = RBAC_PANELS.filter(
    (panel) => panel.key === "profile" || hasPermission(user, panel.perm),
  );

  const requestedSection = searchParams.get("section") ?? "";
  const requestedPanel = (searchParams.get("panel") ?? "") as AdminPanelKey | "";
  const activeSchema = permittedSchemas.find((s) => s.key === requestedSection);
  const activePanel = !activeSchema
    ? (permittedPanels.find((p) => p.key === requestedPanel)?.key ?? null)
    : null;

  function collapseOnMobile() {
    if (typeof window !== "undefined" && window.matchMedia?.("(max-width: 900px)").matches) {
      setSidebarCollapsed(true);
    }
  }

  function selectSection(key: string | null) {
    setSearchParams((prev) => nextFilterSearchParams(prev, { section: key, panel: null }));
    collapseOnMobile();
  }

  function selectPanel(key: AdminPanelKey | null) {
    setSearchParams((prev) => nextFilterSearchParams(prev, { section: null, panel: key }));
    collapseOnMobile();
  }

  return (
    <div className="admin-workspace rbac-shell-layout">
      <header className="glass-panel admin-header-card">
        <div className="admin-header-identity">
          <div className="admin-header-title-row">
            <h2>{user.name}</h2>
            <span className="rbac-pill-badge">
              {user.roleName || content.adminWorkspace.eyebrow}
            </span>
            <span className="rbac-pill-badge">Auto-logout: 30m idle</span>
          </div>
          <p className="contact-subtitle">{user.email}</p>
        </div>
        <div className="auth-session-actions">
          {outletCtx?.onToggleDark && (
            <button
              type="button"
              className="btn outline btn-icon"
              aria-label={outletCtx.dark ? "Switch to light mode" : "Switch to dark mode"}
              title={outletCtx.dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={outletCtx.onToggleDark}
            >
              <Icon kind={outletCtx.dark ? "sun" : "moon"} />
            </button>
          )}
          <Link className="btn outline btn-sm" to={routePath("home")}>
            Public Site ↗
          </Link>
          <button type="button" className="btn outline btn-sm" onClick={handleSignOut}>
            {content.adminWorkspace.signOutLabel}
          </button>
        </div>
      </header>

      <div className={`rbac-dashboard-grid${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
        <aside
          id="admin-workspace-sidebar"
          className={`glass-panel ${sidebarCollapsed ? "admin-sidebar-rail" : "rbac-sidebar"}`}
          aria-label="Admin navigation"
        >
          <div className="rbac-sidebar-head">
            <p className={`rbac-nav-heading${sidebarCollapsed ? " admin-rail-label" : ""}`}>
              Workspace
            </p>
            <button
              type="button"
              className="admin-sidebar-toggle"
              aria-expanded={!sidebarCollapsed}
              aria-controls="admin-workspace-sidebar"
              aria-label={sidebarCollapsed ? "Show workspace sidebar" : "Hide workspace sidebar"}
              title={sidebarCollapsed ? "Show workspace" : "Hide workspace"}
              onClick={() => setSidebarCollapsed((c) => !c)}
            >
              <Icon kind="menu" />
            </button>
          </div>

          {!sidebarCollapsed && (
            <>
              <div className="rbac-nav-group">
                <button
                  type="button"
                  className={`rbac-nav-btn${!activeSchema && !activePanel ? " is-active" : ""}`}
                  onClick={() => selectSection(null)}
                >
                  Dashboard Overview
                </button>
                {permittedPanels.map((panel) => (
                  <button
                    key={panel.key}
                    type="button"
                    className={`rbac-nav-btn${activePanel === panel.key ? " is-active" : ""}`}
                    onClick={() => selectPanel(panel.key)}
                  >
                    {panel.label}
                  </button>
                ))}
              </div>

              {permittedSchemas.length > 0 && (
                <div className="rbac-nav-group">
                  <p className="rbac-nav-heading">Website Content</p>
                  {permittedSchemas.map((schema) => (
                    <button
                      key={schema.key}
                      type="button"
                      className={`rbac-nav-btn${activeSchema?.key === schema.key ? " is-active" : ""}`}
                      onClick={() => selectSection(schema.key)}
                    >
                      {schema.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </aside>

        <div className="rbac-main-area">
          {activeSchema ? (
            <AdminSectionManager
              user={user}
              schema={activeSchema}
              imagePresets={sectionConfig?.imagePresets ?? []}
            />
          ) : activePanel === "profile" ? (
            <ProfileSettingsPanel user={user} onUserUpdated={() => void refreshSessionState()} />
          ) : activePanel === "admins" && hasPermission(user, "admins.view") ? (
            <AdminUsersPanel user={user} onRbacChanged={refreshSessionState} />
          ) : activePanel === "roles" && hasPermission(user, "roles.view") ? (
            <RoleManagerPanel user={user} onRbacChanged={refreshSessionState} />
          ) : activePanel === "permissions" && hasPermission(user, "permissions.view") ? (
            <PermissionMatrixPanel user={user} onRbacChanged={refreshSessionState} />
          ) : activePanel === "audit" && hasPermission(user, "audit.view") ? (
            <AuditLogsPanel />
          ) : activePanel === "settings" && hasPermission(user, "settings.view") ? (
            <SiteSettingsPanel user={user} />
          ) : activePanel === "enquiries" && hasPermission(user, "enquiries.view") ? (
            <AdminEnquiriesPanel user={user} />
          ) : (
            <AdminOverviewPanel
              user={user}
              overview={overview}
              onSelectSection={(key) => selectSection(key)}
              onSelectPanel={(key) => selectPanel(key)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
