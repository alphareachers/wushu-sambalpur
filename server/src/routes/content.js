import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { createBoundedLimiter } from "../auth/rateLimitStore.js";
import { getPublicSiteSettings } from "../content/siteSettingsStore.js";
import { listPublicSection } from "../content/store.js";
import {
  submitPendingTestimonial,
  validateVisitorTestimonialBody,
} from "../content/testimonialStore.js";

const router = Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const testimonialLimiter = createBoundedLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  errorMessage: "Too many testimonial submissions. Please wait a few minutes and try again.",
});

export function clearTestimonialRateLimitForTests() {
  void testimonialLimiter.store.resetAll();
}

router.get(
  "/settings",
  wrap(async (_req, res) => {
    const settings = await getPublicSiteSettings();
    res.json({ settings });
  }),
);

router.post(
  "/testimonials",
  testimonialLimiter.middleware,
  wrap(async (req, res) => {
    const validated = validateVisitorTestimonialBody(req.body ?? {});
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const created = await submitPendingTestimonial(validated.data);
    await recordAuditEvent({
      actor: null,
      action: "testimonial.submitted",
      targetType: "content",
      targetId: String(created.id),
      targetLabel: `${created.author} (${created.tag})`,
    });

    res.status(201).json({
      ok: true,
      id: created.id,
      message:
        "Thank you! Your testimonial has been sent for admin approval and will appear publicly once approved.",
    });
  }),
);

router.get(
  "/:section",
  wrap(async (req, res) => {
    const items = await listPublicSection(req.params.section);
    if (!items) {
      res.status(404).json({ error: "Content section not found." });
      return;
    }
    res.json({ items });
  }),
);

export default router;
