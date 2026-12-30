export type Permission = `${string}.${string}`;

export type PermissionSubject = {
  permissions: readonly Permission[];
  isSuperAdmin?: boolean;
};

export const visitorSubject: PermissionSubject = {
  permissions: ["public.view", "enquiry.submit"],
};

let registeredPermissions: readonly Permission[] = [];

/** Stores the authoritative permission identifiers received from `GET /api/admin/meta`. */
export function syncPermissionRegistry(permissions: readonly Permission[]): void {
  registeredPermissions = [...new Set(permissions)];
}

/** Returns the permission identifiers synchronized from the backend registry. */
export function getRegisteredPermissions(): readonly Permission[] {
  return registeredPermissions;
}

/** Clears cached backend permission metadata (used in tests and on sign-out). */
export function resetPermissionRegistryForTests(): void {
  registeredPermissions = [];
}

/** Permission check guard (SOP 5c) used for conditional UI and action gating. */
export function hasPermission(
  subject: PermissionSubject | null | undefined,
  permission: Permission,
): boolean {
  if (!subject || !Array.isArray(subject.permissions)) return false;
  if (subject.isSuperAdmin) return true;
  return subject.permissions.includes(permission);
}
