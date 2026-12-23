import { Router } from "express";
import { recordAuditEvent } from "../auth/auditLogger.js";
import { escapeHtml, isMailerConfigured, sendAuthEmail } from "../auth/mailer.js";
import { hasPermission } from "../auth/permissions.js";
import { createBoundedLimiter } from "../auth/rateLimitStore.js";
import { ensureBootstrapped, listAdmins } from "../auth/rbacStore.js";
import { createEnquiryRecord, validateEnquiryBody } from "../content/enquiryStore.js";

const enquiryLimiter = createBoundedLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  errorMessage: "Too many enquiry submissions. Please wait a few minutes and try again.",
});

export function clearEnquiryRateLimitForTests() {
  void enquiryLimiter.store.resetAll();
}

async function resolveAdminEnquiryRecipients() {
  const recipients = new Set();
  const explicit = (process.env.ENQUIRY_NOTIFY_EMAIL || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  for (const email of explicit) recipients.add(email);

  let activeAdmins = [];
  try {
    await ensureBootstrapped();
    activeAdmins = (await listAdmins({ includeSuperAdmin: true })).filter(
      (admin) => admin.isActive && admin.status === "active" && Boolean(admin.email),
    );
    for (const admin of activeAdmins) {
      if (!admin.isSuperAdmin && hasPermission(admin, "enquiries.manage")) {
        recipients.add(admin.email.trim().toLowerCase());
      }
    }
  } catch {
    // Fall back to configured ADMIN_EMAIL if directory lookup is unavailable
  }

  const envAdmin = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (recipients.size === 0 && envAdmin) {
    recipients.add(envAdmin);
  }
  if (recipients.size === 0) {
    for (const admin of activeAdmins) {
      if (admin.isSuperAdmin) recipients.add(admin.email.trim().toLowerCase());
    }
  }
  return [...recipients];
}

function buildEnquiryEmail(created) {
  const lines = [
    "New visitor enquiry submitted on Sambalpur Wushu District Association:",
    "",
    `Name: ${created.senderName}`,
    `Phone: ${created.phone}`,
    `Email: ${created.email || "Not provided"}`,
    `Topic: ${created.topic}`,
    ...(created.dojoDetails ? [`Dojo Details: ${created.dojoDetails}`] : []),
    "",
    "Message:",
    created.message,
    "",
    `Enquiry Reference: ${created.id}`,
    `DPDP Consent Accepted: ${created.consentAccepted ? "Yes" : "No"}`,
  ];

  const html = `<div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:0 auto;padding:24px;border:1px solid #dbe4f0;border-radius:12px;color:#142d4e;">
    <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#8a5a18;">Sambalpur Wushu District Association</p>
    <h2 style="margin:0 0 16px;color:#142d4e;">New Contact Us Enquiry</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:16px;">
      <tr><td style="padding:6px 0;font-weight:700;width:130px;">Full Name</td><td style="padding:6px 0;">${escapeHtml(created.senderName)}</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Phone</td><td style="padding:6px 0;">${escapeHtml(created.phone)}</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Email</td><td style="padding:6px 0;">${escapeHtml(created.email || "Not provided")}</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;">Topic</td><td style="padding:6px 0;">${escapeHtml(created.topic)}</td></tr>
      ${created.dojoDetails ? `<tr><td style="padding:6px 0;font-weight:700;">Dojo Details</td><td style="padding:6px 0;">${escapeHtml(created.dojoDetails)}</td></tr>` : ""}
    </table>
    <div style="padding:14px 16px;background:#edf3fc;border-radius:10px;white-space:pre-wrap;font-size:14px;line-height:1.55;">${escapeHtml(created.message)}</div>
    <p style="margin:14px 0 0;font-size:12px;color:#64748b;">Ref: ${escapeHtml(created.id)} · DPDP consent recorded. View and update status in the Admin Enquiries panel.</p>
  </div>`;

  return {
    subject: `Sambalpur Wushu — New Enquiry (${created.topic}) from ${created.senderName}`,
    text: lines.join("\n"),
    html,
  };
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

    let emailNotified = false;
    let recipientCount = 0;
    if (isMailerConfigured()) {
      const recipients = await resolveAdminEnquiryRecipients();
      recipientCount = recipients.length;
      if (recipients.length > 0) {
        const emailContent = buildEnquiryEmail(created);
        try {
          await sendAuthEmail({
            to: recipients,
            replyTo: created.email || undefined,
            ...emailContent,
          });
          emailNotified = true;
        } catch (err) {
          console.warn(
            "Enquiry admin email notification failed:",
            err instanceof Error ? err.message : "unknown",
          );
        }
      }
    }

    await recordAuditEvent({
      actor: null,
      action: "enquiry.submitted",
      targetType: "enquiry",
      targetId: created.id,
      targetLabel: created.senderName,
      metadata: { topic: created.topic, emailNotified, recipientCount },
    });

    res.status(201).json({
      ok: true,
      id: created.id,
      emailNotified,
      message: "Thank you! Your enquiry has been sent to the district administration.",
    });
  }),
);

export default router;
