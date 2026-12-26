import type { Permission } from "../../types";

export interface PermissionCategoryGroup {
  key: string;
  label: string;
  tone: string;
  items: { id: Permission; actionLabel: string }[];
}

const PREFIX_META: Record<string, { label: string; tone: string; order: number }> = {
  dashboard: { label: "Dashboard", tone: "tone-cyan", order: 1 },
  audit: { label: "Activity Logs", tone: "tone-cyan", order: 2 },
  news: { label: "News Management", tone: "tone-pink", order: 3 },
  events: { label: "Camps & Events", tone: "tone-gold", order: 4 },
  gallery: { label: "Gallery & Media", tone: "tone-cyan", order: 5 },
  dojos: { label: "Dojo Management", tone: "tone-emerald", order: 6 },
  members: { label: "Members & Officials", tone: "tone-violet", order: 7 },
  recognitions: { label: "Recognitions", tone: "tone-amber", order: 8 },
  testimonials: { label: "Testimonials", tone: "tone-amber", order: 9 },
  faqs: { label: "Visitor FAQs", tone: "tone-amber", order: 10 },
  enquiries: { label: "Enquiries", tone: "tone-pink", order: 11 },
  admins: { label: "Admin Management", tone: "tone-violet", order: 12 },
  roles: { label: "Role Management", tone: "tone-violet", order: 13 },
  permissions: { label: "Permission Matrix", tone: "tone-violet", order: 14 },
  settings: { label: "Website Settings", tone: "tone-emerald", order: 15 },
  notices: { label: "Notice Bar Control", tone: "tone-gold", order: 16 },
};

function formatActionLabel(rawAction: string): string {
  return rawAction
    .split("_")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

/**
 * Organizes raw permission identifiers (e.g. `"news.create"`) into sorted,
 * human-readable module groups for display in profile and role panels.
 */
export function groupPermissionsByModule(
  permissions: readonly Permission[],
): PermissionCategoryGroup[] {
  const buckets = new Map<string, PermissionCategoryGroup>();

  for (const perm of permissions) {
    const [prefix = "other", action = perm] = perm.split(".");
    const meta = PREFIX_META[prefix] ?? {
      label: formatActionLabel(prefix),
      tone: "tone-cyan",
      order: 99,
    };
    const existing = buckets.get(prefix);
    const entry = { id: perm, actionLabel: formatActionLabel(action) };
    if (existing) {
      existing.items.push(entry);
    } else {
      buckets.set(prefix, {
        key: prefix,
        label: meta.label,
        tone: meta.tone,
        items: [entry],
      });
    }
  }

  return [...buckets.values()].sort((a, b) => {
    const orderA = PREFIX_META[a.key]?.order ?? 99;
    const orderB = PREFIX_META[b.key]?.order ?? 99;
    return orderA - orderB;
  });
}

/**
 * Formats a role's permission count and clamped progress percentage against the
 * assignable registry so higher-privilege system roles never display `53/42`.
 */
export function formatRolePermissionSummary(
  grantedCount: number,
  assignableTotal: number,
): { label: string; percent: number } {
  const safeTotal = Math.max(1, assignableTotal);
  const percent = Math.min(100, Math.max(0, Math.round((grantedCount / safeTotal) * 100)));
  const label =
    assignableTotal > 0 && grantedCount > assignableTotal
      ? `${grantedCount} total`
      : `${grantedCount}/${assignableTotal}`;
  return { label, percent };
}
