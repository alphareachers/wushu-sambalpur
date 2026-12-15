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

export async function getAuthContent(): Promise<AuthContentData> {
  return authContent;
}

export async function getAdminSectionConfig(): Promise<{
  schemas: readonly AdminSectionSchema[];
  imagePresets: typeof adminImagePresets;
}> {
  return { schemas: adminSectionSchemas, imagePresets: adminImagePresets };
}

export async function loginWithPassword(input: {
  portal: LoginPortalKey;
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
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        portal: input.portal,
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

export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/me`, {
      credentials: "include",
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
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function getAdminOverview(): Promise<AdminOverviewData | null> {
  try {
    const response = await fetch(`${env.apiBaseUrl}/admin/overview`, {
      credentials: "include",
    });
    if (!response.ok) return null;
    return (await response.json()) as AdminOverviewData;
  } catch {
    return null;
  }
}
