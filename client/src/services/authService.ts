import { env } from "../config/env";
import {
  applyAdminMetadata,
  getAdminImagePresets,
  getAdminSectionSchemas,
  resetAdminMetadataForTests,
} from "../data/adminSchemas";
import { authContent } from "../data/authContent";
import {
  resetPermissionRegistryForTests,
  syncPermissionRegistry,
} from "../shared/permissions/permissions";
import { isValidEmail } from "../shared/utils/security";
import type {
  AdminImagePreset,
  AdminMetaPayload,
  AdminOverviewData,
  AdminSectionSchema,
  AuthContentData,
  AuthUser,
} from "../types";
import { apiRequest } from "./apiClient";

export type LoginResult = { ok: true; user: AuthUser } | { ok: false; message: string };
export type ActionResult = {
  ok: boolean;
  message: string;
  user?: AuthUser;
  requiresRelogin?: boolean;
};

const SERVER_UNREACHABLE_LOGIN =
  "Unable to reach the authentication server. Start the backend server on port 4000 and try again.";

export async function getAuthContent(): Promise<AuthContentData> {
  return authContent;
}

export async function getAdminSectionConfig(): Promise<{
  schemas: readonly AdminSectionSchema[];
  imagePresets: readonly AdminImagePreset[];
  meta: AdminMetaPayload | null;
}> {
  const res = await apiRequest<AdminMetaPayload>("/admin/meta");
  if (!res.ok) {
    throw new Error("Unable to load admin configuration metadata from server.");
  }
  applyAdminMetadata(res.data);
  syncPermissionRegistry(res.data.permissions);
  return {
    schemas: getAdminSectionSchemas(),
    imagePresets: getAdminImagePresets(),
    meta: res.data,
  };
}

export async function loginWithPassword(input: {
  email: string;
  password: string;
}): Promise<LoginResult> {
  const email = input.email.trim();
  if (!isValidEmail(email)) {
    return { ok: false, message: "Please enter a valid admin email address." };
  }
  if (!input.password) {
    return { ok: false, message: "Please enter your password." };
  }

  const res = await apiRequest<{ user?: AuthUser }>("/auth/login", {
    method: "POST",
    body: { email, password: input.password },
  });
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? SERVER_UNREACHABLE_LOGIN
        : res.error || "Sign-in failed. Please verify your credentials.",
    };
  }
  if (!res.data.user) {
    return { ok: false, message: "Sign-in failed. Please verify your credentials." };
  }
  return { ok: true, user: res.data.user };
}

export async function getGoogleAuthConfig(): Promise<{ enabled: boolean; clientId: string }> {
  if (env.googleClientId) {
    return { enabled: true, clientId: env.googleClientId };
  }
  const res = await apiRequest<{ enabled?: boolean; clientId?: string }>("/auth/google/config");
  if (!res.ok) return { enabled: false, clientId: "" };
  const clientId = typeof res.data.clientId === "string" ? res.data.clientId.trim() : "";
  return { enabled: Boolean(res.data.enabled && clientId), clientId };
}

export async function loginWithGoogle(input: { credential: string }): Promise<LoginResult> {
  if (!input.credential) {
    return { ok: false, message: "Missing Google sign-in token." };
  }
  const res = await apiRequest<{ user?: AuthUser }>("/auth/google", {
    method: "POST",
    body: { credential: input.credential },
  });
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? SERVER_UNREACHABLE_LOGIN
        : res.error || "Google sign-in failed. Please verify your registered account.",
    };
  }
  if (!res.data.user) {
    return { ok: false, message: "Google sign-in failed. Please verify your registered account." };
  }
  return { ok: true, user: res.data.user };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const res = await apiRequest<{ authenticated?: boolean; user?: AuthUser }>("/auth/me", {
    timeoutMs: 5000,
  });
  if (!res.ok) return null;
  return res.data.authenticated && res.data.user ? res.data.user : null;
}

export async function logoutUser(): Promise<boolean> {
  resetAdminMetadataForTests();
  resetPermissionRegistryForTests();
  const res = await apiRequest<unknown>("/auth/logout", { method: "POST" });
  return res.ok;
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const res = await apiRequest<{
    user?: AuthUser;
    requiresRelogin?: boolean;
    message?: string;
  }>("/auth/change-password", { method: "POST", body: input });

  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Unable to connect to authentication server."
        : res.error || "Failed to update password.",
    };
  }
  return {
    ok: true,
    user: res.data.user,
    requiresRelogin: Boolean(res.data.requiresRelogin),
    message: res.data.message || "Password updated successfully.",
  };
}

async function postAuthAction(
  path: string,
  body: unknown,
  fallbackError: string,
  defaultSuccess: string,
): Promise<ActionResult> {
  const res = await apiRequest<{ message?: string }>(path, { method: "POST", body });
  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Unable to connect to authentication server."
        : res.error || fallbackError,
    };
  }
  return { ok: true, message: res.data.message || defaultSuccess };
}

export async function forgotPassword(email: string): Promise<ActionResult> {
  if (!isValidEmail(email)) {
    return { ok: false, message: "Please enter a valid registered email address." };
  }
  return postAuthAction(
    "/auth/forgot-password",
    { email: email.trim() },
    "Password recovery request failed.",
    "Recovery instructions processed.",
  );
}

export function resetPasswordWithToken(input: {
  token?: string;
  email?: string;
  code?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  return postAuthAction(
    "/auth/reset-password",
    input,
    "Failed to reset password.",
    "Password reset complete.",
  );
}

export function acceptAdminInvite(input: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  return postAuthAction(
    "/auth/accept-invite",
    input,
    "Failed to activate admin account.",
    "Admin account activated.",
  );
}

export async function getAdminOverview(): Promise<AdminOverviewData | null> {
  const res = await apiRequest<AdminOverviewData>("/admin/overview", { timeoutMs: 6000 });
  return res.ok ? res.data : null;
}
