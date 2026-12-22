import { env } from "../config/env";
import { adminImagePresets, adminSectionSchemas, authContent } from "../data";
import { isValidEmail } from "../shared/utils/security";
import type {
  AdminOverviewData,
  AdminSectionSchema,
  AuthContentData,
  AuthUser,
  LoginPortalKey,
} from "../types";

export type LoginResult = { ok: true; user: AuthUser } | { ok: false; message: string };
export type ActionResult = {
  ok: boolean;
  message: string;
  user?: AuthUser;
  requiresRelogin?: boolean;
};

export type LoginRoleOption = { id: string; name: string; slug: string };

const CSRF_HEADER = { "X-Requested-With": "fetch" } as const;

export async function getAuthContent(): Promise<AuthContentData> {
  return authContent;
}

export async function getLoginRoles(): Promise<LoginRoleOption[]> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/roles`, {
      headers: CSRF_HEADER,
      credentials: "include",
    });
    if (!response.ok) return [];
    const body = (await response.json().catch(() => ({}))) as { roles?: LoginRoleOption[] };
    return Array.isArray(body.roles) ? body.roles : [];
  } catch {
    return [];
  }
}

export async function getAdminSectionConfig(): Promise<{
  schemas: readonly AdminSectionSchema[];
  imagePresets: typeof adminImagePresets;
}> {
  return { schemas: adminSectionSchemas, imagePresets: adminImagePresets };
}

export async function loginWithPassword(input: {
  portal?: LoginPortalKey;
  roleId?: string;
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<LoginResult> {
  const email = input.email.trim();
  if (!isValidEmail(email)) {
    return { ok: false, message: "Please enter a valid admin email address." };
  }
  if (!input.password) {
    return { ok: false, message: "Please enter your password." };
  }

  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      credentials: "include",
      body: JSON.stringify({
        portal: input.portal ?? "districtAdmin",
        roleId: input.roleId,
        email,
        password: input.password,
        rememberMe: Boolean(input.rememberMe),
      }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      user?: AuthUser;
      error?: string;
    };

    if (!response.ok || !body.user) {
      return {
        ok: false,
        message: body.error || "Sign-in failed. Please verify your credentials.",
      };
    }

    return { ok: true, user: body.user };
  } catch {
    return {
      ok: false,
      message:
        "Unable to reach the authentication server. Start the backend server on port 4000 and try again.",
    };
  }
}

export async function getGoogleAuthConfig(): Promise<{ enabled: boolean; clientId: string }> {
  if (env.googleClientId) {
    return { enabled: true, clientId: env.googleClientId };
  }
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/google/config`, {
      headers: CSRF_HEADER,
      credentials: "include",
    });
    if (!response.ok) return { enabled: false, clientId: "" };
    const body = (await response.json().catch(() => ({}))) as {
      enabled?: boolean;
      clientId?: string;
    };
    const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
    return { enabled: Boolean(body.enabled && clientId), clientId };
  } catch {
    return { enabled: false, clientId: "" };
  }
}

export async function loginWithGoogle(input: {
  credential: string;
  rememberMe?: boolean;
}): Promise<LoginResult> {
  if (!input.credential) {
    return { ok: false, message: "Missing Google sign-in token." };
  }
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      credentials: "include",
      body: JSON.stringify({
        credential: input.credential,
        rememberMe: Boolean(input.rememberMe),
      }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      user?: AuthUser;
      error?: string;
    };
    if (!response.ok || !body.user) {
      return {
        ok: false,
        message: body.error || "Google sign-in failed. Please verify your registered account.",
      };
    }
    return { ok: true, user: body.user };
  } catch {
    return {
      ok: false,
      message:
        "Unable to reach the authentication server. Start the backend server on port 4000 and try again.",
    };
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(5000)
        : undefined;
    const response = await fetch(`${env.apiBaseUrl}/auth/me`, {
      headers: CSRF_HEADER,
      credentials: "include",
      signal,
    });
    if (!response.ok) return null;
    const body = (await response.json().catch(() => ({}))) as {
      authenticated?: boolean;
      user?: AuthUser;
    };
    return body.authenticated && body.user ? body.user : null;
  } catch {
    return null;
  }
}

export async function logoutUser(): Promise<boolean> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/logout`, {
      method: "POST",
      headers: CSRF_HEADER,
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      credentials: "include",
      body: JSON.stringify(input),
    });
    const body = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      user?: AuthUser;
      requiresRelogin?: boolean;
      message?: string;
      error?: string;
    };
    if (!response.ok) {
      return { ok: false, message: body.error || "Failed to update password." };
    }
    return {
      ok: true,
      user: body.user,
      requiresRelogin: Boolean(body.requiresRelogin),
      message: body.message || "Password updated successfully.",
    };
  } catch {
    return { ok: false, message: "Unable to connect to authentication server." };
  }
}

export async function forgotPassword(email: string): Promise<ActionResult> {
  if (!isValidEmail(email)) {
    return { ok: false, message: "Please enter a valid registered email address." };
  }
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      body: JSON.stringify({ email: email.trim() }),
    });
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
    };
    if (!response.ok) {
      return { ok: false, message: body.error || "Password recovery request failed." };
    }
    return { ok: true, message: body.message || "Recovery instructions processed." };
  } catch {
    return { ok: false, message: "Unable to connect to authentication server." };
  }
}

export async function resetPasswordWithToken(input: {
  token?: string;
  email?: string;
  code?: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      body: JSON.stringify(input),
    });
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
    };
    if (!response.ok) {
      return { ok: false, message: body.error || "Failed to reset password." };
    }
    return { ok: true, message: body.message || "Password reset complete." };
  } catch {
    return { ok: false, message: "Unable to connect to authentication server." };
  }
}

export async function acceptAdminInvite(input: {
  token: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/accept-invite`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...CSRF_HEADER },
      body: JSON.stringify(input),
    });
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
      error?: string;
    };
    if (!response.ok) {
      return { ok: false, message: body.error || "Failed to activate admin account." };
    }
    return { ok: true, message: body.message || "Admin account activated." };
  } catch {
    return { ok: false, message: "Unable to connect to authentication server." };
  }
}

export async function getAdminOverview(): Promise<AdminOverviewData | null> {
  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(6000)
        : undefined;
    const response = await fetch(`${env.apiBaseUrl}/admin/overview`, {
      headers: CSRF_HEADER,
      credentials: "include",
      signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as AdminOverviewData;
  } catch {
    return null;
  }
}
