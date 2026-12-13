import { enquiryLimits } from "../../config/siteSettings";

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Validates URLs before rendering them in links or embeds to block `javascript:` and `data:` payloads. */
export function isSafeUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") || trimmed.startsWith("#/")) return true;
  try {
    const parsed = new URL(trimmed, "https://localhost");
    return SAFE_URL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/** Strips control characters and normalizes excess whitespace from user-entered fields. */
export function sanitizeTextInput(value: string): string {
  return [...value]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("")
    .trim();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s\-()]{7,18}$/;

export type EnquiryPayload = {
  senderName: string;
  email?: string;
  phone: string;
  topic: string;
  dojoDetails?: string;
  message: string;
};

export function validateEnquiryPayload(payload: EnquiryPayload): string | null {
  const name = sanitizeTextInput(payload.senderName);
  const email = sanitizeTextInput(payload.email ?? "");
  const phone = sanitizeTextInput(payload.phone);
  const message = sanitizeTextInput(payload.message);
  const dojo = sanitizeTextInput(payload.dojoDetails ?? "");

  if (!name || !phone || !message) {
    return "Please fill in your name, phone number, and enquiry message.";
  }
  if (name.length < 2 || name.length > enquiryLimits.maxNameLength) {
    return `Name must be between 2 and ${enquiryLimits.maxNameLength} characters.`;
  }
  if (phone.length > enquiryLimits.maxPhoneLength || !PHONE_RE.test(phone)) {
    return "Please enter a valid phone number.";
  }
  if (email && (email.length > enquiryLimits.maxEmailLength || !EMAIL_RE.test(email))) {
    return "Please enter a valid email address.";
  }
  if (dojo.length > enquiryLimits.maxDojoLength) {
    return `Dojo details must be under ${enquiryLimits.maxDojoLength} characters.`;
  }
  if (
    message.length < enquiryLimits.minMessageLength ||
    message.length > enquiryLimits.maxMessageLength
  ) {
    return `Message must be between ${enquiryLimits.minMessageLength} and ${enquiryLimits.maxMessageLength} characters.`;
  }
  return null;
}
