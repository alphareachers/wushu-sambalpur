export type Permission =
  | "public.view"
  | "enquiry.submit"
  | "dashboard.view"
  | "dashboard.analytics"
  | "audit.view"
  | "news.view"
  | "news.create"
  | "news.edit"
  | "news.publish"
  | "news.unpublish"
  | "news.delete"
  | "events.view"
  | "events.create"
  | "events.edit"
  | "events.publish"
  | "events.unpublish"
  | "events.delete"
  | "gallery.view"
  | "gallery.upload_images"
  | "gallery.upload_videos"
  | "gallery.edit"
  | "gallery.delete"
  | "members.view"
  | "members.create"
  | "members.edit"
  | "members.delete"
  | "dojos.view"
  | "dojos.create"
  | "dojos.edit"
  | "dojos.delete"
  | "recognitions.view"
  | "recognitions.create"
  | "recognitions.edit"
  | "recognitions.delete"
  | "testimonials.manage"
  | "faqs.manage"
  | "enquiries.view"
  | "enquiries.manage"
  | "enquiries.delete"
  | "admins.view"
  | "admins.create"
  | "admins.edit"
  | "admins.deactivate"
  | "admins.delete"
  | "admins.assign_role"
  | "roles.view"
  | "roles.create"
  | "roles.edit"
  | "roles.delete"
  | "permissions.view"
  | "permissions.assign"
  | "permissions.remove"
  | "permissions.edit_meta"
  | "settings.view"
  | "settings.edit"
  | "notices.manage";

export type PermissionSubject = {
  permissions: readonly Permission[];
  isSuperAdmin?: boolean;
};

export const visitorSubject: PermissionSubject = {
  permissions: ["public.view", "enquiry.submit"],
};

export const DEFAULT_ROLE_PERMISSIONS = {
  visitor: visitorSubject.permissions,
  editor: [
    "dashboard.view",
    "news.view",
    "news.create",
    "news.edit",
    "news.publish",
    "events.view",
    "events.create",
    "events.edit",
  ] as readonly Permission[],
  mediaManager: [
    "dashboard.view",
    "gallery.view",
    "gallery.upload_images",
    "gallery.upload_videos",
    "gallery.edit",
    "gallery.delete",
  ] as readonly Permission[],
  districtAdmin: [
    "dashboard.view",
    "dashboard.analytics",
    "audit.view",
    "news.view",
    "news.create",
    "news.edit",
    "news.publish",
    "news.unpublish",
    "news.delete",
    "events.view",
    "events.create",
    "events.edit",
    "events.publish",
    "events.unpublish",
    "events.delete",
    "gallery.view",
    "gallery.upload_images",
    "gallery.upload_videos",
    "gallery.edit",
    "gallery.delete",
    "members.view",
    "members.create",
    "members.edit",
    "members.delete",
    "dojos.view",
    "dojos.create",
    "dojos.edit",
    "dojos.delete",
    "recognitions.view",
    "recognitions.create",
    "recognitions.edit",
    "recognitions.delete",
    "testimonials.manage",
    "faqs.manage",
    "enquiries.view",
    "enquiries.manage",
    "enquiries.delete",
    "admins.view",
    "admins.create",
    "admins.edit",
    "admins.deactivate",
    "admins.delete",
    "admins.assign_role",
    "roles.view",
    "roles.create",
    "roles.edit",
    "roles.delete",
    "permissions.view",
    "permissions.assign",
    "permissions.remove",
    "permissions.edit_meta",
    "settings.view",
    "settings.edit",
    "notices.manage",
  ] as readonly Permission[],
};

/** Permission check guard (SOP 5c) used for conditional UI and action gating. */
export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: Permission,
): boolean {
  if (!subject || !Array.isArray(subject.permissions)) return false;
  if (subject.isSuperAdmin) return true;
  return subject.permissions.includes(permission);
}
