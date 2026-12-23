import { CONTENT_PERMISSION_DEFINITIONS } from "./permissionContentDefs.js";

export const PERMISSION_CATEGORIES = [
  "Dashboard",
  "News Management",
  "Events Management",
  "Gallery Management",
  "Members & Officials",
  "Dojo Management",
  "Recognitions & Community",
  "Enquiries Management",
  "Admin Management",
  "Role Management",
  "Permission Management",
  "Website Settings",
];

const ADMIN_PERMISSION_DEFINITIONS = [
  // Enquiries Management
  {
    id: "enquiries.view",
    name: "View Enquiries",
    description: "Read visitor contact and dojo affiliation enquiries.",
    category: "Enquiries Management",
    isProtected: false,
  },
  {
    id: "enquiries.manage",
    name: "Manage Enquiries",
    description: "Update enquiry status and internal resolution notes.",
    category: "Enquiries Management",
    isProtected: false,
  },
  {
    id: "enquiries.delete",
    name: "Delete Enquiries",
    description: "Delete resolved or spam contact enquiries.",
    category: "Enquiries Management",
    isProtected: false,
  },

  // Admin Management
  {
    id: "admins.view",
    name: "View Admins",
    description: "View registered administrator accounts and login activity.",
    category: "Admin Management",
    isProtected: true,
  },
  {
    id: "admins.create",
    name: "Create Admins",
    description: "Create and invite new administrator accounts.",
    category: "Admin Management",
    isProtected: true,
  },
  {
    id: "admins.edit",
    name: "Edit Admins",
    description: "Edit administrator names and profile status.",
    category: "Admin Management",
    isProtected: true,
  },
  {
    id: "admins.deactivate",
    name: "Activate / Deactivate Admins",
    description: "Enable or suspend administrator account access.",
    category: "Admin Management",
    isProtected: true,
  },
  {
    id: "admins.delete",
    name: "Delete Admins",
    description: "Delete administrator accounts (protected against removing the last Super Admin).",
    category: "Admin Management",
    isProtected: true,
  },
  {
    id: "admins.assign_role",
    name: "Assign Admin Roles",
    description: "Assign or change an administrator's RBAC role.",
    category: "Admin Management",
    isProtected: true,
  },

  // Role Management
  {
    id: "roles.view",
    name: "View Roles",
    description: "View dynamic RBAC roles and assigned user counts.",
    category: "Role Management",
    isProtected: true,
  },
  {
    id: "roles.create",
    name: "Create Roles",
    description: "Create new custom RBAC roles with selected permissions.",
    category: "Role Management",
    isProtected: true,
  },
  {
    id: "roles.edit",
    name: "Edit Roles",
    description: "Modify custom role details and assigned permission sets.",
    category: "Role Management",
    isProtected: true,
  },
  {
    id: "roles.delete",
    name: "Delete Roles",
    description: "Delete unassigned non-system roles.",
    category: "Role Management",
    isProtected: true,
  },

  // Permission Management
  {
    id: "permissions.view",
    name: "View Permissions",
    description: "Browse the backend permission registry and role usage.",
    category: "Permission Management",
    isProtected: true,
  },
  {
    id: "permissions.assign",
    name: "Assign Permissions",
    description: "Grant registered permissions to custom roles.",
    category: "Permission Management",
    isProtected: true,
  },
  {
    id: "permissions.remove",
    name: "Remove Permissions",
    description: "Revoke non-protected permissions from custom roles.",
    category: "Permission Management",
    isProtected: true,
  },
  {
    id: "permissions.edit_meta",
    name: "Edit Permission Descriptions",
    description: "Update display labels and descriptions without changing system identifiers.",
    category: "Permission Management",
    isProtected: true,
  },

  // Website Settings
  {
    id: "settings.view",
    name: "View Website Settings",
    description: "Inspect configurable district website settings and contact metadata.",
    category: "Website Settings",
    isProtected: false,
  },
  {
    id: "settings.edit",
    name: "Edit Website Settings",
    description: "Update updates ticker, sponsor visibility, and district contact settings.",
    category: "Website Settings",
    isProtected: true,
  },
  {
    id: "notices.manage",
    name: "Manage Notice Section",
    description:
      "Choose whether specific news dispatches and events appear or stay hidden in the public Notice section.",
    category: "Website Settings",
    isProtected: false,
  },
];

export const PERMISSION_REGISTRY = [
  ...CONTENT_PERMISSION_DEFINITIONS,
  ...ADMIN_PERMISSION_DEFINITIONS,
];

export const PERMISSION_MAP = new Map(PERMISSION_REGISTRY.map((p) => [p.id, p]));
export const ALL_PERMISSION_IDS = PERMISSION_REGISTRY.map((p) => p.id);
export const SUPER_ADMIN_GUARDED_IDS = new Set([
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
]);

export function isValidPermissionId(id) {
  return typeof id === "string" && PERMISSION_MAP.has(id);
}

export function validatePermissionList(list) {
  if (!Array.isArray(list)) {
    return { ok: false, error: "Permissions must be provided as an array." };
  }
  const unique = [];
  const seen = new Set();
  for (const raw of list) {
    if (typeof raw !== "string" || !PERMISSION_MAP.has(raw)) {
      return {
        ok: false,
        error: `Unknown or unregistered permission identifier: ${String(raw)}`,
      };
    }
    if (!seen.has(raw)) {
      seen.add(raw);
      unique.push(raw);
    }
  }
  return { ok: true, permissions: unique };
}
