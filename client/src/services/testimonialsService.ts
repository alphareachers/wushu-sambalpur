import { enquiryLimits } from "../config/siteSettings";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import { validateTestimonialPayload, type TestimonialPayload } from "../shared/utils/security";
import type { TestimonialItem } from "../types";
import { apiRequest } from "./apiClient";
import { fetchPublicSectionWithFallback } from "./contentApiClient";

export type TestimonialSubmitResult = {
  ok: boolean;
  message: string;
};

let lastTestimonialSubmittedAt = 0;

export function resetTestimonialCooldownForTests() {
  lastTestimonialSubmittedAt = 0;
}

const loadTestimonialsFallback =
  import.meta.env.DEV || import.meta.env.MODE === "test"
    ? () => import("../data/about/testimonials").then((m) => m.testimonials)
    : undefined;

export async function getTestimonials(): Promise<TestimonialItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return fetchPublicSectionWithFallback("testimonials", loadTestimonialsFallback);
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

  const res = await apiRequest<{ ok?: boolean; message?: string }>("/content/testimonials", {
    method: "POST",
    csrf: false,
    timeoutMs: 6000,
    body: payload,
  });

  if (!res.ok) {
    return {
      ok: false,
      message: res.networkError
        ? "Unable to reach the server right now. Please ensure the backend is running and try again."
        : res.error || "Unable to submit your testimonial right now. Please try again later.",
    };
  }

  if (!res.data.ok) {
    return {
      ok: false,
      message: "Unable to submit your testimonial right now. Please try again later.",
    };
  }

  lastTestimonialSubmittedAt = now;
  return {
    ok: true,
    message:
      res.data.message ||
      "Thank you! Your testimonial has been sent for admin approval and will appear publicly once approved.",
  };
}
