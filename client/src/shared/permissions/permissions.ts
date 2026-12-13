/**
 * Permission-based access control foundation (SOP 5c).
 * Features always check a permission key via `hasPermission`, never a role name.
 */
export type Permission =
  | "public.view"
  | "enquiry.submit"
  | "news.create"
  | "news.publish"
  | "events.manage"
  | "media.upload"
  | "dojos.manage"
  | "users.manage"
  | "settings.edit"
  | "audit.view";

export type PermissionSubject = {
  permissions: readonly Permission[];
};

export const DEFAULT_ROLE_PERMISSIONS = {
  visitor: ["public.view", "enquiry.submit"] as const,
  mediaManager: ["public.view", "enquiry.submit", "media.upload"] as const,
  editor: [
    "public.view",
    "enquiry.submit",
    "news.create",
    "news.publish",
    "events.manage",
    "dojos.manage",
  ] as const,
  districtAdmin: [
    "public.view",
    "enquiry.submit",
    "news.create",
    "news.publish",
    "events.manage",
    "media.upload",
    "dojos.manage",
    "users.manage",
    "settings.edit",
    "audit.view",
  ] as const,
};

export const visitorSubject: PermissionSubject = {
  permissions: DEFAULT_ROLE_PERMISSIONS.visitor,
};

export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: Permission,
): boolean {
  if (!subject) return false;
  return subject.permissions.includes(permission);
}
