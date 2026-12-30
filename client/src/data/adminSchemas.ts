import type {
  AdminFieldLimitSpec,
  AdminImagePreset,
  AdminMetaPayload,
  AdminSectionSchema,
  AdminValidationMeta,
} from "../types";

let loadedMetadata: AdminMetaPayload | null = null;

/** Stores backend-provided section schemas, field limits, and presets from `GET /api/admin/meta`. */
export function applyAdminMetadata(payload: AdminMetaPayload): void {
  loadedMetadata = payload;
}

/** Returns the currently hydrated backend admin metadata, or `null` before fetch. */
export function getLoadedAdminMetadata(): AdminMetaPayload | null {
  return loadedMetadata;
}

export function getAdminSectionSchemas(): readonly AdminSectionSchema[] {
  return loadedMetadata?.sections ?? [];
}

export function getAdminImagePresets(): readonly AdminImagePreset[] {
  return loadedMetadata?.imagePresets ?? [];
}

export function getAdminFieldLimits(
  sectionKey: string,
): Record<string, AdminFieldLimitSpec> | undefined {
  return loadedMetadata?.fieldLimits[sectionKey];
}

export function getAdminValidationMeta(): AdminValidationMeta | null {
  return loadedMetadata?.validation ?? null;
}

/** Clears cached admin schema metadata (used in tests and on sign-out). */
export function resetAdminMetadataForTests(): void {
  loadedMetadata = null;
}
