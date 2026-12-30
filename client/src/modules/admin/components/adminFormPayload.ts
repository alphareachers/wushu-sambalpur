import type { AdminRecordEnvelope } from "../../../services/adminContentService";
import type {
  AdminSectionSchema,
  GalleryMediaItem,
  MedalRecord,
  NoticeDisplayMode,
} from "../../../types";

export function buildInitialFormValues(
  schema: AdminSectionSchema,
  initial?: AdminRecordEnvelope,
): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {};
  for (const field of schema.fields) {
    if (field.type === "checkbox") {
      values[field.key] = Boolean(initial?.[field.key]);
    } else if (field.type === "image" || field.type === "video") {
      const asset = initial?.[field.key] as { src?: string } | undefined;
      values[field.key] = asset?.src ?? "";
    } else if (field.type === "mediaItem") {
      values[field.key] = "";
    } else if (field.type === "select") {
      const raw = initial?.[field.key];
      values[field.key] = typeof raw === "string" && raw ? raw : (field.options?.[0] ?? "");
    } else {
      const raw = initial?.[field.key];
      values[field.key] = typeof raw === "string" ? raw : "";
    }
  }
  return values;
}

export function buildRecordSubmitPayload({
  schema,
  initialId,
  values,
  mediaItems,
  medals,
  noticeDisplay,
  canManageNotices,
}: {
  schema: AdminSectionSchema;
  initialId?: string;
  values: Record<string, string | boolean>;
  mediaItems: GalleryMediaItem[];
  medals: MedalRecord[];
  noticeDisplay: NoticeDisplayMode;
  canManageNotices?: boolean;
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of schema.fields) {
    const val = values[field.key];
    if (field.type === "image" || field.type === "video") {
      const src = typeof val === "string" ? val.trim() : "";
      if (src) {
        payload[field.key] = {
          src,
          alt: String(values.title || schema.singularLabel),
          kind: field.type === "video" ? "video" : "photo",
        };
      }
    } else if (field.type === "mediaItem") {
      const cleaned = mediaItems
        .filter((item) => item.src.trim().length > 0)
        .map((item, idx) => ({
          id: item.id || `${initialId || "new"}-item-${idx + 1}`,
          src: item.src.trim(),
          alt: item.alt || String(values.title || schema.singularLabel),
          kind: item.kind === "video" ? "video" : "photo",
        }));
      const hasVideos = cleaned.some((item) => item.kind === "video");
      const hasPhotos = cleaned.some((item) => item.kind === "photo");
      payload.type = hasVideos && !hasPhotos ? "videos" : "photos";
      if (cleaned.length > 0) {
        payload.media = cleaned;
      }
    } else {
      payload[field.key] = val;
    }
  }
  if (schema.supportsMedals) {
    const cleanedMedals = medals.filter((m) => m.athlete.trim().length > 0);
    if (cleanedMedals.length > 0) payload.medals = cleanedMedals;
  }
  if (canManageNotices && (schema.key === "news" || schema.key === "events")) {
    payload.noticeDisplay = noticeDisplay;
  }
  return payload;
}
