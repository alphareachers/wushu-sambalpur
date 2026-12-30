import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import { hasPermission } from "../../../shared/permissions/permissions";
import type { AdminSectionSchema, AuthUser } from "../../../types";

export function recordHeading(item: AdminRecordEnvelope): string {
  return String(item.title || item.question || item.author || item.quote || item.id);
}

export function recordMeta(item: AdminRecordEnvelope): string {
  const parts = [
    item.role,
    item.category,
    item.locality,
    item.designation,
    item.date || item.startDate,
    item.type,
    item.tag,
  ].filter((v): v is string => typeof v === "string" && v.length > 0);
  return parts.join(" · ");
}

export function resolveSectionPermissions(user: AuthUser, schema: AdminSectionSchema) {
  const publishPermission =
    schema.key === "news"
      ? "news.publish"
      : schema.key === "events"
        ? "events.publish"
        : schema.hidePermission;
  const isNoticeSection = schema.key === "news" || schema.key === "events";
  return {
    canCreate:
      schema.allowCreate !== false &&
      (hasPermission(user, schema.createPermission) ||
        (schema.key === "gallery" && hasPermission(user, "gallery.upload_videos"))),
    canEdit: schema.allowEdit !== false && hasPermission(user, schema.editPermission),
    canHide: hasPermission(user, schema.hidePermission),
    canPublish: hasPermission(user, publishPermission),
    canDelete: hasPermission(user, schema.deletePermission),
    canUploadGalleryPhotos:
      schema.key !== "gallery" ||
      hasPermission(user, "gallery.upload_images") ||
      hasPermission(user, "gallery.edit"),
    canUploadGalleryVideos:
      schema.key !== "gallery" || hasPermission(user, "gallery.upload_videos"),
    isNoticeSection,
    isTestimonials: schema.key === "testimonials",
    canManageNotices: isNoticeSection && hasPermission(user, "notices.manage"),
  };
}
