import { enquiryLimits } from "../config/siteSettings";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { validateEnquiryPayload } from "../shared/utils/security";
import type { EnquiryPayload } from "../shared/utils/security";
import { apiRequest } from "./apiClient";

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

  const res = await apiRequest<{ ok?: boolean; message?: string }>("/enquiries", {
    method: "POST",
    csrf: false,
    timeoutMs: 6000,
    body: payload,
  });

  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Unable to reach the enquiry server right now. Please ensure the backend server is running or contact our office directly."
        : res.error || "Unable to send your enquiry right now. Please try again later.",
    };
  }

  if (!res.data.ok) {
    return {
      ok: false,
      message: "Unable to send your enquiry right now. Please try again later.",
    };
  }

  lastSubmittedAt = now;
  return {
    ok: true,
    message:
      res.data.message || "Thank you! Your enquiry has been sent to the district administration.",
  };
}
