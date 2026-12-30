// @ts-check
import {
  ALLOWED_IMAGE_FORMATS,
  ALLOWED_VIDEO_FORMATS,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
} from "../services/cloudinaryService.js";
import { ALL_PERMISSION_IDS } from "../auth/permissionRegistry.js";
import {
  ACTIVITY_TYPES,
  ADMIN_IMAGE_PRESETS,
  DOJO_LOCALITIES,
  MEDAL_TIERS,
  MEDAL_VALUES,
  NOTICE_DISPLAY_MODES,
} from "./common.js";
import { dojoSchemaDef } from "./dojoSchema.js";
import { eventSchemaDef } from "./eventSchema.js";
import { faqSchemaDef } from "./faqSchema.js";
import { gallerySchemaDef } from "./gallerySchema.js";
import { memberSchemaDef } from "./memberSchema.js";
import { newsSchemaDef } from "./newsSchema.js";
import { recognitionSchemaDef } from "./recognitionSchema.js";
import { testimonialSchemaDef } from "./testimonialSchema.js";

export const ORDERED_SECTION_SCHEMAS = [
  newsSchemaDef,
  eventSchemaDef,
  gallerySchemaDef,
  dojoSchemaDef,
  memberSchemaDef,
  recognitionSchemaDef,
  testimonialSchemaDef,
  faqSchemaDef,
];

export const SECTION_SCHEMA_MAP = Object.fromEntries(
  ORDERED_SECTION_SCHEMAS.map((def) => [def.key, def]),
);

export const SECTION_PERMISSIONS = Object.fromEntries(
  ORDERED_SECTION_SCHEMAS.map((def) => [def.key, def.permissions]),
);

export function normalizeSectionWithSchema(section, raw, id) {
  const def = SECTION_SCHEMA_MAP[section];
  if (!def) {
    throw new Error("Unsupported content section.");
  }
  return def.normalize(raw || {}, id);
}

export function buildAdminMetadataPayload() {
  const sections = ORDERED_SECTION_SCHEMAS.map((def) => ({
    key: def.key,
    label: def.label,
    singularLabel: def.singularLabel,
    description: def.description,
    visitorTarget: def.visitorTarget,
    viewPermission: def.permissions.view,
    createPermission: def.permissions.create,
    ...(def.permissions.createVideo ? { createVideoPermission: def.permissions.createVideo } : {}),
    editPermission: def.permissions.edit,
    hidePermission: def.permissions.hide,
    deletePermission: def.permissions.delete,
    ...(def.allowCreate === false ? { allowCreate: false } : {}),
    ...(def.allowEdit === false ? { allowEdit: false } : {}),
    ...(def.supportsMedals ? { supportsMedals: true } : {}),
    fields: def.fields.map((field) => ({ ...field })),
  }));

  const fieldLimits = Object.fromEntries(
    ORDERED_SECTION_SCHEMAS.map((def) => [
      def.key,
      Object.fromEntries(
        def.fields.map((field) => [
          field.key,
          {
            type: field.type,
            required: Boolean(field.required),
            ...(field.maxLength !== undefined ? { maxLength: field.maxLength } : {}),
            ...(field.options ? { options: [...field.options] } : {}),
          },
        ]),
      ),
    ]),
  );

  return {
    sections,
    fieldLimits,
    permissions: [...ALL_PERMISSION_IDS],
    imagePresets: ADMIN_IMAGE_PRESETS,
    validation: {
      activityTypes: [...ACTIVITY_TYPES],
      dojoLocalities: [...DOJO_LOCALITIES],
      medalValues: [...MEDAL_VALUES],
      medalTiers: [...MEDAL_TIERS],
      noticeDisplayModes: [...NOTICE_DISPLAY_MODES],
      uploads: {
        image: {
          maxBytes: MAX_IMAGE_UPLOAD_BYTES,
          allowedFormats: ALLOWED_IMAGE_FORMATS.split(","),
        },
        video: {
          maxBytes: MAX_VIDEO_UPLOAD_BYTES,
          allowedFormats: ALLOWED_VIDEO_FORMATS.split(","),
        },
      },
    },
  };
}

export {
  ADMIN_IMAGE_PRESETS,
  NOTICE_DISPLAY_MODES,
  cleanText,
  isCloudinaryMediaUrl,
  isSafeMediaOrLink,
  isValidIsoDate,
  makeRecordId,
  normalizeNoticeDisplay,
} from "./common.js";
