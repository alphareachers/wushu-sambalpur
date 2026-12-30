// @ts-check
import { escapeHtml } from "./mailer.js";

/**
 * Builds the single-use activation email for newly invited administrators.
 * @param {{ admin: { email: string; name: string; roleName: string }; inviteUrl: string }} params
 */
export function buildAdminInviteEmail({ admin, inviteUrl }) {
  return {
    to: admin.email,
    subject: "Sambalpur Wushu District Association — Admin Account Activation",
    text: `Hello ${admin.name},\n\nYou have been invited as ${admin.roleName} on the Sambalpur Wushu District Association portal.\nSet your password and activate your account using this single-use link (valid for 48 hours):\n${inviteUrl}`,
    html: `<p>Hello ${escapeHtml(admin.name)},</p><p>You have been invited as <strong>${escapeHtml(admin.roleName)}</strong> on the Sambalpur Wushu District Association portal.</p><p><a href="${inviteUrl}">Activate Admin Account</a></p>`,
  };
}

/** Builds the security alert email sent when an admin account sign-in email is updated. */
export function buildAdminEmailChangedEmail({ previous, updated, actor }) {
  return {
    to: previous.email,
    subject: "Sambalpur Wushu District Association — Sign-in Email Updated",
    text: `Hello ${previous.name},\n\nThe sign-in email for your ${updated.roleName} account was changed from ${previous.email} to ${updated.email} by ${actor.name}. Active sessions were signed out for security. Contact the administrator immediately if you did not authorize this change.`,
    html: `<p>Hello ${escapeHtml(previous.name)},</p><p>The sign-in email for your <strong>${escapeHtml(updated.roleName)}</strong> account was changed from <code>${escapeHtml(previous.email)}</code> to <code>${escapeHtml(updated.email)}</code> by ${escapeHtml(actor.name)}.</p><p>All active sessions have been signed out for security. Contact the administrator immediately if you did not authorize this change.</p>`,
  };
}
