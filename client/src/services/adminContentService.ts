import type { AdminSectionKey, NoticeDisplayMode } from "../types";
import { apiRequest } from "./apiClient";
import { invalidatePublicSectionCache } from "./contentApiClient";

export type AdminRecordEnvelope<T = Record<string, unknown>> = T & {
  id: string;
  hidden?: boolean;
  isDraft?: boolean;
};

type ApiItemResult<T> =
  | { ok: true; item: AdminRecordEnvelope<T>; savedAsDraft?: boolean; message?: string }
  | { ok: false; message: string };

type ApiDeleteResult = { ok: true } | { ok: false; message: string };

type MutationResponse = {
  item: AdminRecordEnvelope;
  savedAsDraft?: boolean;
  message?: string;
};

async function mutateAdminRecord(
  section: AdminSectionKey,
  path: string,
  method: "POST" | "PUT" | "PATCH",
  body: Record<string, unknown>,
  fallbackError: string,
  networkError: string,
): Promise<ApiItemResult<Record<string, unknown>>> {
  const res = await apiRequest<MutationResponse>(path, { method, body });
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError ? networkError : res.error || fallbackError,
    };
  }
  invalidatePublicSectionCache(section);
  return {
    ok: true,
    item: res.data.item,
    savedAsDraft: Boolean(res.data.savedAsDraft),
    message: res.data.message,
  };
}

export async function listAdminSection(
  section: AdminSectionKey,
): Promise<{ ok: true; items: AdminRecordEnvelope[] } | { ok: false; message: string }> {
  const res = await apiRequest<{ items?: AdminRecordEnvelope[] }>(`/admin/content/${section}`);
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Backend server unreachable. Check port 4000 and try again."
        : res.error || "Unable to load records.",
    };
  }
  return { ok: true, items: Array.isArray(res.data.items) ? res.data.items : [] };
}

export function createAdminRecord(
  section: AdminSectionKey,
  payload: Record<string, unknown>,
): Promise<ApiItemResult<Record<string, unknown>>> {
  return mutateAdminRecord(
    section,
    `/admin/content/${section}`,
    "POST",
    payload,
    "Unable to save record.",
    "Backend server unreachable while saving record.",
  );
}

export function updateAdminRecord(
  section: AdminSectionKey,
  id: string,
  payload: Record<string, unknown>,
): Promise<ApiItemResult<Record<string, unknown>>> {
  return mutateAdminRecord(
    section,
    `/admin/content/${section}/${id}`,
    "PUT",
    payload,
    "Unable to update record.",
    "Backend server unreachable while updating record.",
  );
}

export function setAdminRecordVisibility(
  section: AdminSectionKey,
  id: string,
  hidden: boolean,
): Promise<ApiItemResult<Record<string, unknown>>> {
  return mutateAdminRecord(
    section,
    `/admin/content/${section}/${id}/visibility`,
    "PATCH",
    { hidden },
    "Unable to change record visibility.",
    "Backend server unreachable while updating visibility.",
  );
}

export function setAdminRecordNoticeDisplay(
  section: "news" | "events",
  id: string,
  noticeDisplay: NoticeDisplayMode,
): Promise<ApiItemResult<Record<string, unknown>>> {
  return mutateAdminRecord(
    section,
    `/admin/content/${section}/${id}/notice`,
    "PATCH",
    { noticeDisplay },
    "Unable to update notice display.",
    "Backend server unreachable while updating notice display.",
  );
}

export async function deleteAdminRecord(
  section: AdminSectionKey,
  id: string,
): Promise<ApiDeleteResult> {
  const res = await apiRequest<unknown>(`/admin/content/${section}/${id}`, { method: "DELETE" });
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Backend server unreachable while deleting record."
        : res.error || "Unable to delete record.",
    };
  }
  invalidatePublicSectionCache(section);
  return { ok: true };
}
