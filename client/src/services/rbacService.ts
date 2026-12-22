import { env } from "../config/env";
import { invalidatePublicSiteSettingsCache } from "./siteContentService";
import type {
  AdminAccount,
  AdminEnquiryItem,
  AuditLogEntry,
  Permission,
  RbacRole,
  RegistryPermission,
  WebsiteSettingsData,
} from "../types";

async function apiJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "fetch",
      ...(options.headers ?? {}),
    },
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return body;
}

export async function listAdminUsers(filters?: {
  search?: string;
  roleId?: string;
  status?: string;
}): Promise<AdminAccount[]> {
  const params = new URLSearchParams();
  if (filters?.search) params.set("search", filters.search);
  if (filters?.roleId) params.set("roleId", filters.roleId);
  if (filters?.status) params.set("status", filters.status);
  const qs = params.toString();
  const data = await apiJson<{ items: AdminAccount[] }>(`/admin/users${qs ? `?${qs}` : ""}`);
  return data.items;
}

export async function createAdminUser(input: {
  name: string;
  email: string;
  roleId: string;
  isActive: boolean;
  password?: string;
  confirmPassword?: string;
}): Promise<{ item: AdminAccount; inviteSent: boolean; message: string }> {
  return apiJson(`/admin/users`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function resendAdminInvite(
  adminId: string,
): Promise<{ ok: boolean; inviteSent: boolean; message: string }> {
  return apiJson(`/admin/users/${encodeURIComponent(adminId)}/resend-invite`, {
    method: "POST",
  });
}

export async function updateAdminUser(
  adminId: string,
  input: { name?: string; email?: string; roleId?: string; isActive?: boolean },
): Promise<AdminAccount> {
  const data = await apiJson<{ item: AdminAccount }>(
    `/admin/users/${encodeURIComponent(adminId)}`,
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
  );
  return data.item;
}

export async function deleteAdminUser(adminId: string): Promise<void> {
  await apiJson<{ ok: boolean }>(`/admin/users/${encodeURIComponent(adminId)}`, {
    method: "DELETE",
  });
}

export async function listRoles(): Promise<RbacRole[]> {
  const data = await apiJson<{ items: RbacRole[] }>("/admin/roles");
  return data.items;
}

export async function createRole(input: {
  name: string;
  description: string;
  permissions: Permission[];
  initialAdmin: {
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
  };
}): Promise<{ item: RbacRole; createdAdmin?: AdminAccount | null }> {
  return apiJson<{ item: RbacRole; createdAdmin?: AdminAccount | null }>("/admin/roles", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateRole(
  roleId: string,
  input: { name?: string; description?: string; permissions?: Permission[] },
): Promise<RbacRole> {
  const data = await apiJson<{ item: RbacRole }>(`/admin/roles/${encodeURIComponent(roleId)}`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
  return data.item;
}

export async function deleteRole(roleId: string): Promise<void> {
  await apiJson<{ ok: boolean }>(`/admin/roles/${encodeURIComponent(roleId)}`, {
    method: "DELETE",
  });
}

export async function listRegistryPermissions(): Promise<{
  categories: string[];
  items: RegistryPermission[];
}> {
  return apiJson("/admin/permissions");
}

export async function updatePermissionMeta(
  key: Permission,
  input: { name?: string; description?: string },
): Promise<RegistryPermission> {
  const data = await apiJson<{ item: RegistryPermission }>(
    `/admin/permissions/${encodeURIComponent(key)}/meta`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return data.item;
}

export async function setPermissionRoles(key: Permission, roleIds: string[]): Promise<void> {
  await apiJson<{ ok: boolean }>(`/admin/permissions/${encodeURIComponent(key)}/roles`, {
    method: "PUT",
    body: JSON.stringify({ roleIds }),
  });
}

export async function listAuditLogs(filters?: {
  targetType?: string;
  search?: string;
  limit?: number;
}): Promise<AuditLogEntry[]> {
  const params = new URLSearchParams();
  if (filters?.targetType) params.set("targetType", filters.targetType);
  if (filters?.search) params.set("search", filters.search);
  if (filters?.limit) params.set("limit", String(filters.limit));
  const qs = params.toString();
  const data = await apiJson<{ items: AuditLogEntry[] }>(`/admin/audit-logs${qs ? `?${qs}` : ""}`);
  return data.items;
}

export async function getSiteSettings(): Promise<WebsiteSettingsData> {
  const data = await apiJson<{ settings: WebsiteSettingsData }>("/admin/settings");
  return data.settings;
}

export async function updateSiteSettings(
  input: Partial<WebsiteSettingsData>,
): Promise<WebsiteSettingsData> {
  const data = await apiJson<{ settings: WebsiteSettingsData }>("/admin/settings", {
    method: "PUT",
    body: JSON.stringify(input),
  });
  invalidatePublicSiteSettingsCache();
  return data.settings;
}

export async function listAdminEnquiries(): Promise<AdminEnquiryItem[]> {
  const data = await apiJson<{ items: AdminEnquiryItem[] }>("/admin/enquiries");
  return data.items;
}

export async function updateAdminEnquiry(
  id: string,
  input: { status: AdminEnquiryItem["status"]; notes: string },
): Promise<AdminEnquiryItem> {
  const data = await apiJson<{ item: AdminEnquiryItem }>(
    `/admin/enquiries/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  return data.item;
}

export async function deleteAdminEnquiry(id: string): Promise<void> {
  await apiJson<{ ok: boolean }>(`/admin/enquiries/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
