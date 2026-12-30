import { env } from "../config/env";

export const CSRF_HEADERS = { "X-Requested-With": "fetch" } as const;

export type ApiRequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  csrf?: boolean;
  timeoutMs?: number;
};

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string; networkError?: boolean };

function resolveTimeoutSignal(
  timeoutMs?: number,
  existing?: AbortSignal | null,
): AbortSignal | undefined {
  if (existing) return existing;
  if (!timeoutMs || typeof AbortSignal === "undefined" || !("timeout" in AbortSignal)) {
    return undefined;
  }
  return AbortSignal.timeout(timeoutMs);
}

/**
 * Shared JSON API request wrapper enforcing credentials, CSRF header (`X-Requested-With: fetch`),
 * optional request timeout, and normalized error handling across all client services.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<T>> {
  const { body, csrf = true, timeoutMs, signal, headers, ...rest } = options;
  const resolvedHeaders: Record<string, string> = {
    ...(csrf ? CSRF_HEADERS : {}),
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...((headers as Record<string, string> | undefined) ?? {}),
  };

  try {
    const response = await fetch(`${env.apiBaseUrl}${path}`, {
      credentials: "include",
      ...rest,
      headers: resolvedHeaders,
      ...(body !== undefined
        ? { body: typeof body === "string" ? body : JSON.stringify(body) }
        : {}),
      signal: resolveTimeoutSignal(timeoutMs, signal),
    });

    const parsed = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: parsed.error || `Request failed (${response.status})`,
      };
    }
    return { ok: true, status: response.status, data: parsed };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      networkError: true,
      error: err instanceof Error ? err.message : "Network error while contacting server.",
    };
  }
}

/** Executes `apiRequest` and throws an `Error` with the normalized message if `!ok`. */
export async function apiJson<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const result = await apiRequest<T>(path, options);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.data;
}
