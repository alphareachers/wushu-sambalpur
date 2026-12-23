import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { requireAuth, requirePermission } from "../auth/permissions.js";
import {
  deleteEnquiryRecord,
  listEnquiryRecords,
  resetEnquiriesForTests,
  updateEnquiryRecord,
} from "../content/enquiryStore.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const router = Router();

router.get(
  "/",
  requireAuth,
  requirePermission("enquiries.view"),
  wrap(async (_req, res) => {
    const items = await listEnquiryRecords();
    res.json({ items });
  }),
);

router.patch(
  "/:id",
  requireAuth,
  requirePermission("enquiries.manage"),
  wrap(async (req, res) => {
    const status = typeof req.body?.status === "string" ? req.body.status : "";
    if (!["new", "in_review", "resolved"].includes(status)) {
      res.status(400).json({ error: "Invalid enquiry status." });
      return;
    }
    const hasNotes = Object.hasOwn(req.body ?? {}, "notes") && typeof req.body?.notes === "string";
    const notes = hasNotes ? req.body.notes.trim().slice(0, 500) : undefined;

    const updated = await updateEnquiryRecord(req.params.id, { status, notes });
    if (!updated) {
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "enquiry.updated",
      targetType: "enquiry",
      targetId: updated.id,
      targetLabel: updated.senderName,
      metadata: { status },
    });

    res.json({ item: updated });
  }),
);

router.delete(
  "/:id",
  requireAuth,
  requirePermission("enquiries.delete"),
  wrap(async (req, res) => {
    const deleted = await deleteEnquiryRecord(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    await recordAuditEvent({
      actor: req.user,
      action: "enquiry.deleted",
      targetType: "enquiry",
      targetId: deleted.id,
      targetLabel: deleted.senderName,
    });

    res.json({ ok: true, id: deleted.id });
  }),
);

export { resetEnquiriesForTests };
export default router;
