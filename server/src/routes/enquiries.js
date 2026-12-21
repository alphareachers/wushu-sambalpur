import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { createBoundedLimiter } from "../auth/rateLimitStore.js";
import { createEnquiryRecord, validateEnquiryBody } from "../content/enquiryStore.js";

const enquiryLimiter = createBoundedLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  errorMessage: "Too many enquiry submissions. Please wait a few minutes and try again.",
});

export function clearEnquiryRateLimitForTests() {
  void enquiryLimiter.store.resetAll();
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const router = Router();

router.post(
  "/",
  enquiryLimiter.middleware,
  wrap(async (req, res) => {
    const validated = validateEnquiryBody(req.body ?? {});
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const created = await createEnquiryRecord(validated.data);
    await recordAuditEvent({
      actor: null,
      action: "enquiry.submitted",
      targetType: "enquiry",
      targetId: created.id,
      targetLabel: created.senderName,
      metadata: { topic: created.topic },
    });

    res.status(201).json({
      ok: true,
      id: created.id,
      message: "Thank you! Your enquiry has been sent to the district administration.",
    });
  }),
);

export default router;
