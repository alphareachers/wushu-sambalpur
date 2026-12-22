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

export const PERMISSION_REGISTRY = [
  // Dashboard
  {
    id: "dashboard.view",
    name: "View Dashboard",
    description: "Access the district admin workspace overview.",
    category: "Dashboard",
    isProtected: true,
  },
  {
    id: "dashboard.analytics",
    name: "View Analytics",
    description: "View content, member, and role summary metrics in the dashboard.",
    category: "Dashboard",
    isProtected: false,
  },
  {
    id: "audit.view",
    name: "View Activity Logs",
    description: "Inspect administrative activity and security audit trails.",
    category: "Dashboard",
    isProtected: true,
  },

  // News Management
  {
    id: "news.view",
    name: "View News",
    description: "View all news dispatches including hidden drafts.",
    category: "News Management",
    isProtected: false,
  },
  {
    id: "news.create",
    name: "Create News",
    description: "Create new news dispatches and tournament reports.",
    category: "News Management",
    isProtected: false,
  },
  {
    id: "news.edit",
    name: "Edit News",
    description: "Modify existing news dispatches and attached medal winners.",
    category: "News Management",
    isProtected: false,
  },
  {
    id: "news.publish",
    name: "Publish News",
    description: "Publish and show news dispatches on the public website.",
    category: "News Management",
    isProtected: false,
  },
  {
    id: "news.unpublish",
    name: "Unpublish News",
    description: "Hide news dispatches from the public website without deleting them.",
    category: "News Management",
    isProtected: false,
  },
  {
    id: "news.delete",
    name: "Delete News",
    description: "Permanently delete news dispatches from the database.",
    category: "News Management",
    isProtected: false,
  },

  // Events Management
  {
    id: "events.view",
    name: "View Events",
    description: "View all camps, workshops, and tournament schedules.",
    category: "Events Management",
    isProtected: false,
  },
  {
    id: "events.create",
    name: "Create Events",
    description: "Add new camps, workshops, and championships.",
    category: "Events Management",
    isProtected: false,
  },
  {
    id: "events.edit",
    name: "Edit Events",
    description: "Edit dates, venues, and details of scheduled events.",
    category: "Events Management",
    isProtected: false,
  },
  {
    id: "events.publish",
    name: "Publish Events",
    description: "Publish events to the public calendar and listings.",
    category: "Events Management",
    isProtected: false,
  },
  {
    id: "events.unpublish",
    name: "Unpublish Events",
    description: "Hide events from public listings.",
    category: "Events Management",
    isProtected: false,
  },
  {
    id: "events.delete",
    name: "Delete Events",
    description: "Permanently delete camp and event records.",
    category: "Events Management",
    isProtected: false,
  },

  // Gallery Management
  {
    id: "gallery.view",
    name: "View Gallery & Media",
    description: "View all media photo albums and video highlight items.",
    category: "Gallery Management",
    isProtected: false,
  },
  {
    id: "gallery.upload_images",
    name: "Upload Images & Media",
    description: "Add and configure photo gallery and image media entries.",
    category: "Gallery Management",
    isProtected: false,
  },
  {
    id: "gallery.upload_videos",
    name: "Upload Videos & Media",
    description: "Add and configure video highlight media entries.",
    category: "Gallery Management",
    isProtected: false,
  },
  {
    id: "gallery.edit",
    name: "Edit Gallery Media Items",
    description: "Update gallery media titles, summaries, captions, and visibility.",
    category: "Gallery Management",
    isProtected: false,
  },
  {
    id: "gallery.delete",
    name: "Delete Gallery Media Items",
    description: "Permanently delete photo or video media entries from the gallery.",
    category: "Gallery Management",
    isProtected: false,
  },

  // Members & Officials
  {
    id: "members.view",
    name: "View Members",
    description: "View association officials and executive member records.",
    category: "Members & Officials",
    isProtected: false,
  },
  {
    id: "members.create",
    name: "Add Members",
    description: "Add new district officials or executive committee members.",
    category: "Members & Officials",
    isProtected: false,
  },
  {
    id: "members.edit",
    name: "Edit Members",
    description: "Update member roles, hierarchies, and contact visibility.",
    category: "Members & Officials",
    isProtected: false,
  },
  {
    id: "members.delete",
    name: "Delete Members",
    description: "Remove association member records.",
    category: "Members & Officials",
    isProtected: false,
  },

  // Dojo Management
  {
    id: "dojos.view",
    name: "View Dojos",
    description: "View affiliated district training centres.",
    category: "Dojo Management",
    isProtected: false,
  },
  {
    id: "dojos.create",
    name: "Add Dojos",
    description: "Register new affiliated Sambalpur Wushu dojos.",
    category: "Dojo Management",
    isProtected: false,
  },
  {
    id: "dojos.edit",
    name: "Edit Dojos",
    description: "Update dojo timings, coaches, and locations.",
    category: "Dojo Management",
    isProtected: false,
  },
  {
    id: "dojos.delete",
    name: "Delete Dojos",
    description: "Remove affiliated dojo listings.",
    category: "Dojo Management",
    isProtected: false,
  },

  // Recognitions & Community
  {
    id: "recognitions.view",
    name: "View Recognitions & Community",
    description: "View recognitions, testimonials, and visitor FAQs.",
    category: "Recognitions & Community",
    isProtected: false,
  },
  {
    id: "recognitions.create",
    name: "Add Recognitions",
    description: "Add governing body affiliations and recognitions.",
    category: "Recognitions & Community",
    isProtected: false,
  },
  {
    id: "recognitions.edit",
    name: "Edit Recognitions",
    description: "Edit affiliation details and visibility.",
    category: "Recognitions & Community",
    isProtected: false,
  },
  {
    id: "recognitions.delete",
    name: "Delete Recognitions",
    description: "Remove recognition records.",
    category: "Recognitions & Community",
    isProtected: false,
  },
  {
    id: "testimonials.manage",
    name: "Manage Testimonials",
    description: "Create, edit, hide, or delete athlete and coach testimonials.",
    category: "Recognitions & Community",
    isProtected: false,
  },
  {
    id: "faqs.manage",
    name: "Manage FAQs",
    description: "Create, edit, hide, or delete visitor FAQs.",
    category: "Recognitions & Community",
    isProtected: false,
  },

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
