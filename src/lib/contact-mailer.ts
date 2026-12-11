import nodemailer from "nodemailer";

export interface ContactNotificationPayload {
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  receivedAtIso?: string;
}

export type ContactMailProviderName = "resend" | "smtp";

export interface ContactMailConfigStatus {
  configured: boolean;
  providers: ContactMailProviderName[];
  recipientEmail: string;
  preferredProvider: "auto" | ContactMailProviderName;
}

export interface ContactEmailDeliveryResult {
  delivered: boolean;
  provider: ContactMailProviderName | null;
  status: "sent" | "not_configured" | "failed";
  errorMessage?: string;
}

const FALLBACK_OWNER_EMAIL = "prasanthgokul736@gmail.com";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderLine(raw: string): string {
  return raw.replace(/[\r\n]+/g, " ").trim();
}

function getSmtpSettings() {
  const user =
    process.env.SMTP_USER?.trim() || process.env.GMAIL_USER?.trim() || "";
  const rawPass =
    process.env.SMTP_PASS?.trim() ||
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    "";
  if (!user || !rawPass) return null;

  const isGmail = user.toLowerCase().endsWith("@gmail.com");
  const pass = isGmail ? rawPass.replace(/\s+/g, "") : rawPass;
  const host =
    process.env.SMTP_HOST?.trim() || (isGmail ? "smtp.gmail.com" : "");
  if (!host) return null;

  const parsedPort = Number.parseInt(process.env.SMTP_PORT?.trim() || "", 10);
  const port = Number.isFinite(parsedPort) ? parsedPort : 465;
  const secure =
    process.env.SMTP_SECURE?.trim() !== ""
      ? process.env.SMTP_SECURE?.trim() !== "false"
      : port === 465;
  const from = process.env.SMTP_FROM?.trim() || `"Portfolio Contact" <${user}>`;

  return { host, port, secure, user, pass, from };
}

function getResendSettings() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  if (!apiKey) return null;
  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Portfolio Contact <onboarding@resend.dev>";
  return { apiKey, from };
}

export function getContactMailConfigurationStatus(
  profileEmail?: string | null
): ContactMailConfigStatus {
  const recipientEmail =
    process.env.CONTACT_NOTIFY_TO?.trim() ||
    profileEmail?.trim() ||
    FALLBACK_OWNER_EMAIL;

  const providers: ContactMailProviderName[] = [];
  if (getResendSettings()) providers.push("resend");
  if (getSmtpSettings()) providers.push("smtp");

  const rawPreferred = process.env.CONTACT_EMAIL_PROVIDER?.trim().toLowerCase();
  const preferredProvider =
    rawPreferred === "resend" || rawPreferred === "smtp"
      ? rawPreferred
      : "auto";

  return {
    configured: providers.length > 0,
    providers,
    recipientEmail,
    preferredProvider,
  };
}

function buildEmailBodies(payload: ContactNotificationPayload) {
  const sentAt = payload.receivedAtIso ?? new Date().toISOString();
  const cleanSubject = sanitizeHeaderLine(payload.subject);
  const emailSubject = `[Portfolio Contact] ${cleanSubject} — from ${sanitizeHeaderLine(payload.sender_name)}`;

  const text = [
    "New message submitted from your Portfolio Contact Form",
    "----------------------------------------------------",
    `From:    ${payload.sender_name} <${payload.sender_email}>`,
    `Subject: ${payload.subject}`,
    `Time:    ${sentAt}`,
    "",
    "Message:",
    payload.message,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;padding:20px;background:#0b101b;color:#f4f7fb;border:1px solid #263248;border-radius:10px;">
      <p style="margin:0 0 8px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#39ddf5;">Portfolio Contact Notification</p>
      <h2 style="margin:0 0 16px;font-size:18px;color:#f4f7fb;">${escapeHtml(cleanSubject)}</h2>
      <p style="margin:4px 0;font-size:14px;color:#cbd5e1;"><strong>Sender:</strong> ${escapeHtml(payload.sender_name)}</p>
      <p style="margin:4px 0;font-size:14px;color:#cbd5e1;"><strong>Email:</strong> ${escapeHtml(payload.sender_email)}</p>
      <p style="margin:4px 0 16px;font-size:12px;color:#94a3b8;"><strong>Received:</strong> ${escapeHtml(sentAt)}</p>
      <div style="padding:14px 16px;background:#101622;border:1px solid #263248;border-radius:8px;white-space:pre-wrap;font-size:14px;line-height:1.6;color:#f4f7fb;">${escapeHtml(payload.message)}</div>
    </div>
  `.trim();

  return { emailSubject, text, html };
}

async function sendViaResend(
  recipientEmail: string,
  payload: ContactNotificationPayload
): Promise<ContactEmailDeliveryResult> {
  const settings = getResendSettings();
  if (!settings) {
    return { delivered: false, provider: null, status: "not_configured" };
  }

  const { emailSubject, text, html } = buildEmailBodies(payload);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${settings.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: settings.from,
      to: [recipientEmail],
      reply_to: payload.sender_email,
      subject: emailSubject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    return {
      delivered: false,
      provider: "resend",
      status: "failed",
      errorMessage: `Resend HTTP ${response.status}: ${errText.slice(0, 180)}`,
    };
  }

  return { delivered: true, provider: "resend", status: "sent" };
}

async function sendViaSmtp(
  recipientEmail: string,
  payload: ContactNotificationPayload
): Promise<ContactEmailDeliveryResult> {
  const settings = getSmtpSettings();
  if (!settings) {
    return { delivered: false, provider: null, status: "not_configured" };
  }

  const { emailSubject, text, html } = buildEmailBodies(payload);
  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: {
      user: settings.user,
      pass: settings.pass,
    },
  });

  const safeSenderName = sanitizeHeaderLine(payload.sender_name);
  await transporter.sendMail({
    from: {
      name: `${safeSenderName} via Portfolio`,
      address: settings.user,
    },
    to: recipientEmail,
    replyTo: {
      name: safeSenderName,
      address: payload.sender_email,
    },
    subject: emailSubject,
    text,
    html,
  });

  return { delivered: true, provider: "smtp", status: "sent" };
}

/**
 * Sends a contact notification email via Resend HTTPS API and/or Gmail SMTP
 * using configured credentials, with clean fallback when multiple providers are configured.
 */
export async function sendContactNotificationEmail(
  payload: ContactNotificationPayload,
  profileEmail?: string | null
): Promise<ContactEmailDeliveryResult> {
  const config = getContactMailConfigurationStatus(profileEmail);
  if (!config.configured) {
    return { delivered: false, provider: null, status: "not_configured" };
  }

  const orderedProviders: ContactMailProviderName[] =
    config.preferredProvider === "smtp" && config.providers.includes("smtp")
      ? ["smtp", ...config.providers.filter((p) => p !== "smtp")]
      : config.preferredProvider === "resend" &&
          config.providers.includes("resend")
        ? ["resend", ...config.providers.filter((p) => p !== "resend")]
        : config.providers;

  let lastFailure: ContactEmailDeliveryResult | null = null;
  for (const provider of orderedProviders) {
    try {
      const result =
        provider === "resend"
          ? await sendViaResend(config.recipientEmail, payload)
          : await sendViaSmtp(config.recipientEmail, payload);
      if (result.delivered) return result;
      lastFailure = result;
    } catch (err) {
      lastFailure = {
        delivered: false,
        provider,
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message : "Unknown mail transport error.",
      };
    }
  }

  return (
    lastFailure ?? {
      delivered: false,
      provider: null,
      status: "failed",
      errorMessage: "All configured mail providers failed.",
    }
  );
}
