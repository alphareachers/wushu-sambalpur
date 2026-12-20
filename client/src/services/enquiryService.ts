import { env } from "../config/env";
import { enquiryLimits } from "../config/siteSettings";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { validateEnquiryPayload } from "../shared/utils/security";
import type { EnquiryPayload } from "../shared/utils/security";

export type EnquiryResult = {
  ok: boolean;
  message: string;
};

let lastSubmittedAt = 0;

export function resetEnquiryCooldownForTests() {
  lastSubmittedAt = 0;
}

/**
 * Submits visitor enquiries to `POST /api/enquiries`, enforcing client permission,
 * validation, cooldown checks, and honest server confirmation handling.
 */
export async function submitEnquiry(
  payload: EnquiryPayload,
  now = Date.now(),
): Promise<EnquiryResult> {
  if (!hasPermission(visitorSubject, "enquiry.submit")) {
    return { ok: false, message: "You do not have permission to submit enquiries." };
  }

  const validationError = validateEnquiryPayload(payload);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  if (lastSubmittedAt && now - lastSubmittedAt < enquiryLimits.cooldownMs) {
    return { ok: false, message: "Please wait a few seconds before sending another enquiry." };
  }

  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(6000)
        : undefined;
    const response = await fetch(`${env.apiBaseUrl}/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
    const body = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };

    if (!response.ok || !body.ok) {
      return {
        ok: false,
        message: body.error || "Unable to send your enquiry right now. Please try again later.",
      };
    }

    lastSubmittedAt = now;
    return {
      ok: true,
      message:
        body.message || "Thank you! Your enquiry has been sent to the district administration.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Unable to reach the enquiry server right now. Please ensure the backend server is running or contact our office directly.",
    };
  }
}
