import { env } from "../config/env";
import { testimonials } from "../data";
import { enquiryLimits } from "../config/siteSettings";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { validateTestimonialPayload, type TestimonialPayload } from "../shared/utils/security";
import type { TestimonialItem } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";

export type TestimonialSubmitResult = {
  ok: boolean;
  message: string;
};

let lastTestimonialSubmittedAt = 0;

export function resetTestimonialCooldownForTests() {
  lastTestimonialSubmittedAt = 0;
}

export async function getTestimonials(): Promise<TestimonialItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return fetchPublicSectionWithFallback("testimonials", testimonials);
}

/**
 * Submits a visitor testimonial to `POST /api/content/testimonials` for admin approval.
 * Submissions stay hidden until explicitly approved & published by an administrator.
 */
export async function submitTestimonial(
  payload: TestimonialPayload,
  now = Date.now(),
): Promise<TestimonialSubmitResult> {
  if (!hasPermission(visitorSubject, "public.view")) {
    return { ok: false, message: "Public testimonial submissions are currently unavailable." };
  }

  const validationError = validateTestimonialPayload(payload);
  if (validationError) {
    return { ok: false, message: validationError };
  }

  if (lastTestimonialSubmittedAt && now - lastTestimonialSubmittedAt < enquiryLimits.cooldownMs) {
    return { ok: false, message: "Please wait a few seconds before submitting again." };
  }

  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(6000)
        : undefined;
    const response = await fetch(`${env.apiBaseUrl}/content/testimonials`, {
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
        message:
          body.error || "Unable to submit your testimonial right now. Please try again later.",
      };
    }

    lastTestimonialSubmittedAt = now;
    return {
      ok: true,
      message:
        body.message ||
        "Thank you! Your testimonial has been sent for admin approval and will appear publicly once approved.",
    };
  } catch {
    return {
      ok: false,
      message:
        "Unable to reach the server right now. Please ensure the backend is running and try again.",
    };
  }
}
