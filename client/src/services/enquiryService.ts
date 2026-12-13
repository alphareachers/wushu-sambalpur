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
 * Vendor-independent enquiry adapter (SOP 5e).
 * Enforces permission, validation, and cooldown checks; Milestone 2 connects to `POST /api/enquiries`.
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

  lastSubmittedAt = now;

  return {
    ok: false,
    message: "Demo mode: this message is not sent anywhere yet.",
  };
}
