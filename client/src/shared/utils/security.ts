import { enquiryLimits } from "../../config/siteSettings";

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Validates URLs before rendering them in links or embeds to block `javascript:` and `data:` payloads. */
export function isSafeUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//")) return false;
  if ((trimmed.startsWith("/") && !trimmed.startsWith("//")) || trimmed.startsWith("#/")) {
    return true;
  }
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

export type EnquiryFieldName =
  | "senderName"
  | "phone"
  | "email"
  | "dojoDetails"
  | "message"
  | "consentAccepted";

export type EnquiryPayload = {
  senderName: string;
  email?: string;
  phone: string;
  topic: string;
  dojoDetails?: string;
  message: string;
  consentAccepted?: boolean;
};

/** Normalizes a typed or pasted phone string into up to 10 local Indian digits (stripping +91 if pasted). */
export function sanitizeIndianPhoneDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length > enquiryLimits.phoneDigitsLength && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits.slice(0, enquiryLimits.phoneDigitsLength);
}

function extractIndianLocalDigits(phone: string): string | null {
  const trimmed = sanitizeTextInput(phone);
  if (!trimmed || trimmed.length > enquiryLimits.maxPhoneLength || !PHONE_CHARS_RE.test(trimmed)) {
    return null;
  }
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+91")) {
    digits = digits.slice(2);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits;
}

/** Checks that a phone string is a valid non-trivial 10-digit Indian phone number (with optional +91). */
export function isValidPhoneNumber(phone: string): boolean {
  const digits = extractIndianLocalDigits(phone);
  if (!digits || digits.length !== enquiryLimits.phoneDigitsLength) {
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

  const localDigits = extractIndianLocalDigits(phone);
  if (!phone || !localDigits) {
    errors.phone = `Please enter a valid ${enquiryLimits.phoneDigitsLength}-digit phone number.`;
  } else if (localDigits.length !== enquiryLimits.phoneDigitsLength) {
    errors.phone = `Enter ${enquiryLimits.phoneDigitsLength} digits after ${enquiryLimits.phoneCountryCode} (${localDigits.length}/${enquiryLimits.phoneDigitsLength} entered).`;
  } else if (REPEATED_DIGITS_RE.test(localDigits)) {
    errors.phone = `Enter a valid ${enquiryLimits.phoneDigitsLength}-digit mobile number.`;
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

  if (payload.consentAccepted !== true) {
    errors.consentAccepted =
      "Please accept the Privacy Policy consent before submitting your enquiry.";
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
    fieldErrors.consentAccepted ??
    null
  );
}

export type TestimonialFieldName = "author" | "role" | "tag" | "quote" | "consentAccepted";

export type TestimonialPayload = {
  author: string;
  role: string;
  tag: string;
  quote: string;
  consentAccepted?: boolean;
};

/** Validates visitor-submitted testimonial fields and DPDP display consent. */
export function validateTestimonialFields(
  payload: TestimonialPayload,
): Partial<Record<TestimonialFieldName, string>> {
  const errors: Partial<Record<TestimonialFieldName, string>> = {};
  const author = sanitizeTextInput(payload.author);
  const role = sanitizeTextInput(payload.role);
  const tag = sanitizeTextInput(payload.tag);
  const quote = sanitizeTextInput(payload.quote);

  if (!author) {
    errors.author = "Please enter your full name.";
  } else if (author.length < 2 || author.length > 120 || !HAS_LETTER_RE.test(author)) {
    errors.author = "Name must be 2–120 characters and include letters.";
  }

  if (!role) {
    errors.role = "Please enter your role or affiliation (e.g. Taolu Athlete, Parent).";
  } else if (role.length < 2 || role.length > 140 || !HAS_LETTER_RE.test(role)) {
    errors.role = "Role must be 2–140 characters and include letters.";
  }

  if (!tag || tag.length < 2 || tag.length > 60 || !HAS_LETTER_RE.test(tag)) {
    errors.tag = "Please choose a category.";
  }

  if (!quote) {
    errors.quote = "Please write your testimonial.";
  } else if (quote.length < 15 || quote.length > 800 || !HAS_LETTER_RE.test(quote)) {
    errors.quote = "Testimonial must be between 15 and 800 characters.";
  }

  if (payload.consentAccepted !== true) {
    errors.consentAccepted =
      "Please accept the Privacy Policy consent before submitting your testimonial.";
  }

  return errors;
}

export function validateTestimonialPayload(payload: TestimonialPayload): string | null {
  const fieldErrors = validateTestimonialFields(payload);
  return (
    fieldErrors.author ??
    fieldErrors.role ??
    fieldErrors.tag ??
    fieldErrors.quote ??
    fieldErrors.consentAccepted ??
    null
  );
}
