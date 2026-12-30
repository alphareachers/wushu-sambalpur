import type { Permission } from "../shared/permissions/permissions";

export type { Permission };

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  roleId?: string;
  roleName?: string;
  roleSlug?: string;
  isSuperAdmin?: boolean;
  mustChangePassword?: boolean;
  permissions: Permission[];
  lastLoginAt?: string | null;
  createdAt?: string | null;
}

export type AdminSectionKey =
  | "news"
  | "events"
  | "gallery"
  | "dojos"
  | "members"
  | "recognitions"
  | "testimonials"
  | "faqs";

export type AdminPanelKey =
  | "profile"
  | "admins"
  | "roles"
  | "permissions"
  | "audit"
  | "settings"
  | "enquiries";

export type AdminFieldType =
  | "text"
  | "textarea"
  | "date"
  | "select"
  | "url"
  | "image"
  | "video"
  | "mediaItem"
  | "reportsTo"
  | "checkbox";

export interface AdminFieldSpec {
  key: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  options?: readonly string[];
  helperText?: string;
}

export interface AdminSectionSchema {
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
  allowCreate?: boolean;
  allowEdit?: boolean;
  supportsMedals?: boolean;
  fields: readonly AdminFieldSpec[];
}

export interface AdminModuleSpec {
  id: string;
  sectionKey?: AdminSectionKey;
  panelKey?: AdminPanelKey;
  title: string;
  description: string;
  requiredPermission: Permission;
  visitorTarget: string;
  statusLabel: string;
}

export interface SectionCountSummary {
  total: number;
  published: number;
  hidden: number;
}

export interface EnquiryStatsSummary {
  total: number;
  newCount: number;
  inReviewCount: number;
  resolvedCount: number;
}

export interface MedalStatsSummary {
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

export interface ActivityTrendPoint {
  date: string;
  label: string;
  count: number;
}

export interface AdminOverviewData {
  dbState: string;
  userEmail: string;
  roleName?: string;
  isSuperAdmin?: boolean;
  permissionCount: number;
  permissions: Permission[];
  smtpConfigured?: boolean;
  cloudinaryConfigured?: boolean;
  adminCount?: number | null;
  roleCount?: number | null;
  contentCounts?: Record<string, SectionCountSummary>;
  enquiryStats?: EnquiryStatsSummary | null;
  medalStats?: MedalStatsSummary | null;
  activityTrend?: ActivityTrendPoint[];
  recentActivity?: AuditLogEntry[];
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  roleSlug: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  status: "active" | "pending_invite" | "inactive";
  lastLoginAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface RbacRole {
  id: string;
  name: string;
  slug: string;
  description: string;
  permissions: Permission[];
  isSystemRole: boolean;
  isSuperAdmin: boolean;
  assignedCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface RegistryPermission {
  id: Permission;
  name: string;
  description: string;
  category: string;
  isProtected: boolean;
  roleCount: number;
  roles: { id: string; name: string; isSuperAdmin: boolean }[];
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface PublicSiteSettingsData {
  tickerEnabled: boolean;
  tickerLabel: string;
  sponsorBarEnabled: boolean;
  sponsorPages: string[];
  contactPhone: string;
  contactEmail: string;
  officeAddress: string;
}

export interface WebsiteSettingsData extends PublicSiteSettingsData {
  key: string;
}

export interface AdminEnquiryItem {
  id: string;
  senderName: string;
  phone: string;
  email: string;
  topic: string;
  dojoDetails: string;
  message: string;
  status: "new" | "in_review" | "resolved";
  notes: string;
  createdAt?: string;
}

export interface AuthContentData {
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
  modules: readonly AdminModuleSpec[];
}

export interface AdminImagePreset {
  readonly label: string;
  readonly value: string;
}

export interface AdminFieldLimitSpec {
  type: AdminFieldType;
  required: boolean;
  maxLength?: number;
  options?: readonly string[];
}

export interface AdminValidationMeta {
  activityTypes: readonly string[];
  dojoLocalities: readonly string[];
  medalValues: readonly string[];
  medalTiers: readonly string[];
  noticeDisplayModes: readonly string[];
  uploads: {
    image: { maxBytes: number; allowedFormats: readonly string[] };
    video: { maxBytes: number; allowedFormats: readonly string[] };
  };
}

export interface AdminMetaPayload {
  sections: readonly AdminSectionSchema[];
  fieldLimits: Record<string, Record<string, AdminFieldLimitSpec>>;
  permissions: readonly Permission[];
  imagePresets: readonly AdminImagePreset[];
  validation: AdminValidationMeta;
}
