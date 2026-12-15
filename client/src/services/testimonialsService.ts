import { testimonials } from "../data";
import { hasPermission, visitorSubject } from "../shared/permissions/permissions";
import type { TestimonialItem } from "../types";
import { fetchPublicSectionWithFallback } from "./contentApiClient";

export async function getTestimonials(): Promise<TestimonialItem[]> {
  if (!hasPermission(visitorSubject, "public.view")) return [];
  return fetchPublicSectionWithFallback("testimonials", testimonials);
}
