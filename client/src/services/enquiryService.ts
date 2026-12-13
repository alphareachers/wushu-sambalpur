import { enquiryLimits } from "../config/siteSettings";
import { siteContact } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { sanitizeTextInput, validateEnquiryPayload } from "../shared/utils/security";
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
 * Enforces permission, input validation, and client rate-limiting; Milestone 2 connects to `POST /api/enquiries`.
 */
export function submitEnquiry(payload: EnquiryPayload, now = Date.now()): EnquiryResult {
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
  const cleanName = sanitizeTextInput(payload.senderName);
  const cleanTopic = sanitizeTextInput(payload.topic);

  return {
    ok: true,
    message: `Thank you, ${cleanName}! Your "${cleanTopic}" enquiry has been recorded. For immediate assistance, write to ${siteContact.email} or call ${siteContact.phoneDisplay}.`,
  };
}
