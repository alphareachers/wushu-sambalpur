import nodemailer from "nodemailer";

const DEFAULT_RESEND_FROM = "Sambalpur Wushu <onboarding@resend.dev>";
let customTestTransport = null;

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function setMailerTransportForTests(transport) {
  customTestTransport = transport;
}

export function getResendConfig() {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.RESEND_FROM || process.env.SMTP_FROM || DEFAULT_RESEND_FROM).trim();
  return { apiKey, from };
}

export function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || "").trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || "false").toLowerCase() === "true";
  const user = (process.env.SMTP_USER || "").trim();
  const pass = process.env.SMTP_PASS || "";
  const from = (process.env.SMTP_FROM || user || "").trim();
  return { host, port, secure, user, pass, from };
}

export function getMailerProvider() {
  if (customTestTransport) return "test";
  if (getResendConfig().apiKey) return "resend";
  const smtp = getSmtpConfig();
  if (smtp.host && smtp.port > 0 && smtp.from) return "smtp";
  return "none";
}

export function isMailerConfigured() {
  return getMailerProvider() !== "none";
}

async function sendViaResend({ to, subject, text, html, replyTo }) {
  const { apiKey, from } = getResendConfig();
  const recipients = Array.isArray(to) ? to : [to];
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: recipients,
      ...(replyTo ? { reply_to: replyTo } : {}),
      subject,
      text,
      html,
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload?.message || `Resend delivery failed (${response.status}).`);
    err.code = "MAILER_DELIVERY_FAILED";
    err.status = response.status;
    throw err;
  }
  return payload;
}

function createSmtpTransport() {
  const cfg = getSmtpConfig();
  if (!cfg.host || !cfg.port || !cfg.from) {
    const err = new Error("Email configuration is missing on the server.");
    err.code = "MAILER_NOT_CONFIGURED";
    throw err;
  }
  const auth = cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined;
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth,
  });
}

export async function sendAuthEmail({ to, subject, text, html, replyTo }) {
  if (customTestTransport) {
    const cfg = getSmtpConfig();
    const from = cfg.from || DEFAULT_RESEND_FROM;
    return customTestTransport.sendMail({
      from,
      to,
      ...(replyTo ? { replyTo } : {}),
      subject,
      text,
      html,
    });
  }

  if (getResendConfig().apiKey) {
    return sendViaResend({ to, subject, text, html, replyTo });
  }

  const cfg = getSmtpConfig();
  if (cfg.host && cfg.port > 0 && cfg.from) {
    const transport = createSmtpTransport();
    return transport.sendMail({
      from: cfg.from,
      to,
      ...(replyTo ? { replyTo } : {}),
      subject,
      text,
      html,
    });
  }

  const err = new Error("Email delivery is not configured on the server.");
  err.code = "MAILER_NOT_CONFIGURED";
  throw err;
}
