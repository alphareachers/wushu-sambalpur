import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { createEnquiryRecord, validateEnquiryBody } from "../content/enquiryStore.js";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const submissionAttempts = new Map();

function checkRateLimit(ip, now = Date.now()) {
  const entry = submissionAttempts.get(ip);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    submissionAttempts.set(ip, { count: 1, windowStart: now });
    return false;
  }
  if (entry.count >= MAX_PER_WINDOW) return true;
  entry.count += 1;
  return false;
}

export function clearEnquiryRateLimitForTests() {
  submissionAttempts.clear();
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const router = Router();

router.post(
  "/",
  wrap(async (req, res) => {
    const ip = req.ip || "local";
    if (checkRateLimit(ip)) {
      res.status(429).json({
        error: "Too many enquiry submissions. Please wait a few minutes and try again.",
      });
      return;
    }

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
