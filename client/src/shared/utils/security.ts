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

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_CHARS_RE = /^\+?[\d\s\-()]+$/;
const REPEATED_DIGITS_RE = /^(\d)\1+$/;
const HAS_LETTER_RE = /[A-Za-z]/;

export type EnquiryFieldName = "senderName" | "phone" | "email" | "dojoDetails" | "message";

export type EnquiryPayload = {
  senderName: string;
  email?: string;
  phone: string;
  topic: string;
  dojoDetails?: string;
  message: string;
};

/** Strips disallowed phone characters and enforces the maximum digit cap while preserving a leading `+`. */
export function sanitizePhoneInput(value: string): string {
  const cleaned = sanitizeTextInputPreserveEdgeSpaces(value);
  let result = "";
  let digits = 0;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    if (ch >= "0" && ch <= "9") {
      if (digits >= enquiryLimits.maxPhoneDigits) continue;
      digits += 1;
      result += ch;
    } else if (ch === "+" && result.length === 0) {
      result += ch;
    } else if (ch === " " || ch === "-" || ch === "(" || ch === ")") {
      result += ch;
    }
  }

  return result.slice(0, enquiryLimits.maxPhoneLength);
}

function sanitizeTextInputPreserveEdgeSpaces(value: string): string {
  return [...value]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("");
}

/** Checks that a phone string uses only phone characters and has 10 to 15 non-trivial digits. */
export function isValidPhoneNumber(phone: string): boolean {
  const trimmed = sanitizeTextInput(phone);
  if (trimmed.length > enquiryLimits.maxPhoneLength || !PHONE_CHARS_RE.test(trimmed)) {
    return false;
  }
  const digits = trimmed.replace(/\D/g, "");
  if (
    digits.length < enquiryLimits.minPhoneDigits ||
    digits.length > enquiryLimits.maxPhoneDigits
  ) {
    return false;
  }
  return !REPEATED_DIGITS_RE.test(digits);
}

/** Validates an email address format and rejects consecutive dots. */
export function isValidEmail(email: string): boolean {
  const trimmed = sanitizeTextInput(email);
  if (!trimmed || trimmed.length > enquiryLimits.maxEmailLength) return false;
  if (trimmed.includes("..")) return false;
  return EMAIL_RE.test(trimmed);
}

/** Returns per-field validation messages for the enquiry form and submission service. */
export function validateEnquiryFields(
  payload: EnquiryPayload,
): Partial<Record<EnquiryFieldName, string>> {
  const errors: Partial<Record<EnquiryFieldName, string>> = {};
  const name = sanitizeTextInput(payload.senderName);
  const email = sanitizeTextInput(payload.email ?? "");
  const phone = sanitizeTextInput(payload.phone);
  const message = sanitizeTextInput(payload.message);
  const dojo = sanitizeTextInput(payload.dojoDetails ?? "");

  if (!name) {
    errors.senderName = "Please enter your full name.";
  } else if (
    name.length < enquiryLimits.minNameLength ||
    name.length > enquiryLimits.maxNameLength ||
    !HAS_LETTER_RE.test(name)
  ) {
    errors.senderName = `Name must be ${enquiryLimits.minNameLength}–${enquiryLimits.maxNameLength} characters and include letters.`;
  }

  if (!phone) {
    errors.phone = "Please enter your phone number.";
  } else if (!isValidPhoneNumber(phone)) {
    errors.phone = `Enter a valid phone number (${enquiryLimits.minPhoneDigits}–${enquiryLimits.maxPhoneDigits} digits).`;
  }

  if (email && !isValidEmail(email)) {
    errors.email = "Please enter a valid email address (e.g. name@example.com).";
  }

  if (dojo.length > enquiryLimits.maxDojoLength) {
    errors.dojoDetails = `Dojo details must be under ${enquiryLimits.maxDojoLength} characters.`;
  }

  if (!message) {
    errors.message = "Please enter your enquiry message.";
  } else if (
    message.length < enquiryLimits.minMessageLength ||
    message.length > enquiryLimits.maxMessageLength
  ) {
    errors.message = `Message must be between ${enquiryLimits.minMessageLength} and ${enquiryLimits.maxMessageLength} characters.`;
  }

  return errors;
}

export function validateEnquiryPayload(payload: EnquiryPayload): string | null {
  const name = sanitizeTextInput(payload.senderName);
  const phone = sanitizeTextInput(payload.phone);
  const message = sanitizeTextInput(payload.message);

  if (!name || !phone || !message) {
    return "Please fill in your name, phone number, and enquiry message.";
  }

  const fieldErrors = validateEnquiryFields(payload);
  return (
    fieldErrors.senderName ??
    fieldErrors.phone ??
    fieldErrors.email ??
    fieldErrors.dojoDetails ??
    fieldErrors.message ??
    null
  );
}
