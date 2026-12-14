import type { Permission } from "../shared/permissions/permissions";

export type LoginPortalKey = "districtAdmin" | "editor" | "mediaManager";

export type LoginPortalOption = {
  id: string;
  key: LoginPortalKey;
  title: string;
  subtitle: string;
  badge: string;
  enabled: boolean;
  unavailableNote?: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  permissions: readonly Permission[];
};

export type AdminModuleSpec = {
  id: string;
  title: string;
  description: string;
  requiredPermission: Permission;
  visitorTarget: string;
  statusLabel: string;
};

export type AdminOverviewData = {
  dbState: "connected" | "disconnected";
  userEmail: string;
  permissionCount: number;
  permissions: readonly Permission[];
};

export type AuthContentData = {
  id: string;
  headerLoginLabel: string;
  loginPage: {
    portalSectionLabel: string;
    portalHeading: string;
    portalSubtitle: string;
    formHeading: string;
    formSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    submitLabel: string;
    submittingLabel: string;
    alreadySignedInTitle: string;
    openWorkspaceLabel: string;
    signOutLabel: string;
  };
  adminWorkspace: {
    eyebrow: string;
    title: string;
    subtitle: string;
    unauthenticatedTitle: string;
    unauthenticatedBody: string;
    goToLoginLabel: string;
    signOutLabel: string;
    modulesHeading: string;
    permissionsHeading: string;
    visitPageLabel: string;
  };
  portals: LoginPortalOption[];
  modules: AdminModuleSpec[];
};
