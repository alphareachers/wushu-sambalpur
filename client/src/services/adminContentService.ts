import { env } from "../config/env";
import type { AdminSectionKey, NoticeDisplayMode } from "../types";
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

const CSRF_HEADERS = { "X-Requested-With": "fetch" } as const;

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  const body = (await response.json().catch(() => ({}))) as { error?: string };
  return body.error || fallback;
}

export async function listAdminSection(
  section: AdminSectionKey,
): Promise<{ ok: true; items: AdminRecordEnvelope[] } | { ok: false; message: string }> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}`, {
      headers: CSRF_HEADERS,
      credentials: "include",
    });
    if (!response.ok) {
      return { ok: false, message: await readErrorMessage(response, "Unable to load records.") };
    }
    const body = (await response.json()) as { items?: AdminRecordEnvelope[] };
    return { ok: true, items: Array.isArray(body.items) ? body.items : [] };
  } catch {
    return { ok: false, message: "Backend server unreachable. Check port 4000 and try again." };
  }
}

export async function createAdminRecord(
  section: AdminSectionKey,
  payload: Record<string, unknown>,
): Promise<ApiItemResult<Record<string, unknown>>> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return { ok: false, message: await readErrorMessage(response, "Unable to save record.") };
    }
    const body = (await response.json()) as {
      item: AdminRecordEnvelope;
      savedAsDraft?: boolean;
      message?: string;
    };
    invalidatePublicSectionCache(section);
    return {
      ok: true,
      item: body.item,
      savedAsDraft: Boolean(body.savedAsDraft),
      message: body.message,
    };
  } catch {
    return { ok: false, message: "Backend server unreachable while saving record." };
  }
}

export async function updateAdminRecord(
  section: AdminSectionKey,
  id: string,
  payload: Record<string, unknown>,
): Promise<ApiItemResult<Record<string, unknown>>> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
      credentials: "include",
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return { ok: false, message: await readErrorMessage(response, "Unable to update record.") };
    }
    const body = (await response.json()) as {
      item: AdminRecordEnvelope;
      savedAsDraft?: boolean;
      message?: string;
    };
    invalidatePublicSectionCache(section);
    return {
      ok: true,
      item: body.item,
      savedAsDraft: Boolean(body.savedAsDraft),
      message: body.message,
    };
  } catch {
    return { ok: false, message: "Backend server unreachable while updating record." };
  }
}

export async function setAdminRecordVisibility(
  section: AdminSectionKey,
  id: string,
  hidden: boolean,
): Promise<ApiItemResult<Record<string, unknown>>> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}/${id}/visibility`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
      credentials: "include",
      body: JSON.stringify({ hidden }),
    });
    if (!response.ok) {
      return {
        ok: false,
        message: await readErrorMessage(response, "Unable to change record visibility."),
      };
    }
    const body = (await response.json()) as {
      item: AdminRecordEnvelope;
      savedAsDraft?: boolean;
      message?: string;
    };
    invalidatePublicSectionCache(section);
    return {
      ok: true,
      item: body.item,
      savedAsDraft: Boolean(body.savedAsDraft),
      message: body.message,
    };
  } catch {
    return { ok: false, message: "Backend server unreachable while updating visibility." };
  }
}

export async function setAdminRecordNoticeDisplay(
  section: "news" | "events",
  id: string,
  noticeDisplay: NoticeDisplayMode,
): Promise<ApiItemResult<Record<string, unknown>>> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}/${id}/notice`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...CSRF_HEADERS },
      credentials: "include",
      body: JSON.stringify({ noticeDisplay }),
    });
    if (!response.ok) {
      return {
        ok: false,
        message: await readErrorMessage(response, "Unable to update notice display."),
      };
    }
    const body = (await response.json()) as {
      item: AdminRecordEnvelope;
      savedAsDraft?: boolean;
      message?: string;
    };
    invalidatePublicSectionCache(section);
    return {
      ok: true,
      item: body.item,
      savedAsDraft: Boolean(body.savedAsDraft),
      message: body.message,
    };
  } catch {
    return { ok: false, message: "Backend server unreachable while updating notice display." };
  }
}

export async function deleteAdminRecord(
  section: AdminSectionKey,
  id: string,
): Promise<ApiDeleteResult> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/content/${section}/${id}`, {
      method: "DELETE",
      headers: CSRF_HEADERS,
      credentials: "include",
    });
    if (!response.ok) {
      return { ok: false, message: await readErrorMessage(response, "Unable to delete record.") };
    }
    invalidatePublicSectionCache(section);
    return { ok: true };
  } catch {
    return { ok: false, message: "Backend server unreachable while deleting record." };
  }
}
