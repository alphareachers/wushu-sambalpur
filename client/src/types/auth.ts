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

export type AdminSectionKey =
  | "news"
  | "events"
  | "gallery"
  | "dojos"
  | "members"
  | "recognitions"
  | "testimonials"
  | "faqs";

export type AdminFieldType =
  | "text"
  | "textarea"
  | "date"
  | "select"
  | "checkbox"
  | "url"
  | "image"
  | "reportsTo"
  | "mediaItem";

export type AdminFieldSpec = {
  key: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  options?: readonly string[];
};

export type AdminSectionSchema = {
  key: AdminSectionKey;
  label: string;
  singularLabel: string;
  description: string;
  visitorTarget: string;
  viewPermission: Permission;
  createPermission: Permission;
  editPermission: Permission;
  hidePermission: Permission;
  deletePermission: Permission;
  supportsMedals?: boolean;
  fields: readonly AdminFieldSpec[];
};

export type AdminModuleSpec = {
  id: string;
  sectionKey?: AdminSectionKey;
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
    portalPill: string;
    portalHeading: string;
    portalSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    rememberMeLabel: string;
    forgotPasswordLabel: string;
    forgotPasswordHelp: string;
    submitLabel: string;
    submittingLabel: string;
    switchToAdminLabel: string;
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
