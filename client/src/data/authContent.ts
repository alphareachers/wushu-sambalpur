import type { AuthContentData } from "../types";

export const authContent: AuthContentData = {
  id: "auth-content",
  headerLoginLabel: "Login",
  loginPage: {
    portalPill: "Sambalpur Wushu District Association",
    portalHeading: "Welcome Back",
    portalSubtitle: "Sign in to access your association dashboard",
    emailLabel: "Admin Email",
    emailPlaceholder: "e.g. admin@sambalpurwushu.org",
    passwordLabel: "Password",
    passwordPlaceholder: "••••••••••",
    rememberMeLabel: "Remember me",
    forgotPasswordLabel: "Forgot password?",
    forgotPasswordHelp:
      "Contact the District Administrator or update ADMIN_PASSWORD_HASH in server/.env to reset admin access.",
    submitLabel: "Login",
    submittingLabel: "Signing in…",
    switchToAdminLabel: "Switch to Admin Login",
    alreadySignedInTitle: "Signed in to District Admin Workspace",
    openWorkspaceLabel: "Open Admin Workspace",
    signOutLabel: "Sign Out",
  },
  adminWorkspace: {
    eyebrow: "Backend-Enforced Permissions",
    title: "District Admin Workspace",
    subtitle:
      "Each section below is enabled based on verified server permissions (SOP 5c) rather than client-side role checks.",
    unauthenticatedTitle: "Admin Sign-In Required",
    unauthenticatedBody:
      "Your browser does not have an active District Admin session. Sign in to view permission-gated administrative tools.",
    goToLoginLabel: "Go to Login Page",
    signOutLabel: "Sign Out",
    modulesHeading: "Permitted Admin Sections",
    permissionsHeading: "Granted Session Permissions",
    visitPageLabel: "View Visitor Page",
  },
  portals: [
    {
      id: "portal-district-admin",
      key: "districtAdmin",
      title: "District Admin",
      subtitle:
        "Full district oversight across news publishing, camps & events, dojos, media, users, settings, and audit.",
      badge: "Active",
      enabled: true,
    },
    {
      id: "portal-editor",
      key: "editor",
      title: "Content Editor",
      subtitle: "Draft news dispatches, camps & event schedules, and dojo listings.",
      badge: "Coming Soon",
      enabled: false,
      unavailableNote:
        "Content Editor login opens in a future update. Only the District Admin section is active right now.",
    },
    {
      id: "portal-media-manager",
      key: "mediaManager",
      title: "Media Manager",
      subtitle: "Upload camp photography, gallery albums, and district media assets.",
      badge: "Coming Soon",
      enabled: false,
      unavailableNote:
        "Media Manager login opens in a future update. Only the District Admin section is active right now.",
    },
  ],
  modules: [
    {
      id: "mod-news",
      title: "News & Dispatches",
      description:
        "Create and publish official mat dispatches, trial announcements, and medal results.",
      requiredPermission: "news.publish",
      visitorTarget: "news",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-events",
      title: "Camps & Events",
      description: "Manage conditioning camps, referee workshops, championships, and trial dates.",
      requiredPermission: "events.manage",
      visitorTarget: "events",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-media",
      title: "Gallery & Media",
      description: "Upload photography and highlight media linked to camps and tournaments.",
      requiredPermission: "media.upload",
      visitorTarget: "gallery",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-dojos",
      title: "Affiliated Dojos",
      description:
        "Maintain Sambalpur training centres, instructors, schedules, and locality details.",
      requiredPermission: "dojos.manage",
      visitorTarget: "dojos",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-users",
      title: "Users & Roles",
      description: "Provision staff accounts, assign permission sets, and disable inactive access.",
      requiredPermission: "users.manage",
      visitorTarget: "members",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-settings",
      title: "Site Settings & Ticker",
      description:
        "Configure the Updates ticker, homepage preview counts, and sponsors visibility.",
      requiredPermission: "settings.edit",
      visitorTarget: "home",
      statusLabel: "CMS CRUD in next phase",
    },
    {
      id: "mod-audit",
      title: "Audit & System Health",
      description: "Inspect authenticated backend status, active permissions, and security logs.",
      requiredPermission: "audit.view",
      visitorTarget: "home",
      statusLabel: "Connected to Server",
    },
  ],
};
