/**
 * Shared email utility — Workers-compatible transactional email delivery.
 *
 * Delivery strategy:
 *   1. If `RESEND_API_KEY` is configured, sends over HTTPS via Resend REST API
 *      (recommended for Cloudflare Workers so outbound SMTP isn't throttled).
 *   2. Otherwise, falls back to direct SMTP with automatic 3-account failover
 *      (`SMTP_*_1` -> `SMTP_*_2` -> `SMTP_*_3` -> legacy `SMTP_*`) via `worker-mailer`
 *      using `cloudflare:sockets` / TCP sockets.
 */

import { WorkerMailer } from "worker-mailer";
import { getRuntimeEnv } from "@/lib/server/cloudflareEnv";

interface SmtpAccount {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

function parseAddress(raw: string): { name?: string; email: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.*?)\s*<([^>]+)>$/);
  if (match) {
    const name = match[1].replace(/^["']|["']$/g, "").trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { email: trimmed };
}

async function loadSmtpAccounts(): Promise<SmtpAccount[]> {
  const accounts: SmtpAccount[] = [];

  for (const suffix of ["_1", "_2", "_3"]) {
    const user = await getRuntimeEnv(`SMTP_USER${suffix}`);
    const pass = await getRuntimeEnv(`SMTP_PASS${suffix}`);
    if (!user || !pass) continue;

    accounts.push({
      host: (await getRuntimeEnv(`SMTP_HOST${suffix}`)) || "smtp.gmail.com",
      port: parseInt((await getRuntimeEnv(`SMTP_PORT${suffix}`)) || "587", 10),
      user,
      pass,
      from: (await getRuntimeEnv(`SMTP_FROM${suffix}`)) || user,
    });
  }

  if (accounts.length === 0) {
    const user = await getRuntimeEnv("SMTP_USER");
    const pass = await getRuntimeEnv("SMTP_PASS");
    if (user && pass) {
      accounts.push({
        host: (await getRuntimeEnv("SMTP_HOST")) || "smtp.gmail.com",
        port: parseInt((await getRuntimeEnv("SMTP_PORT")) || "587", 10),
        user,
        pass,
        from: (await getRuntimeEnv("SMTP_FROM")) || user,
      });
    }
  }

  if (accounts.length === 0) {
    throw new Error(
      "No email transport configured. Set RESEND_API_KEY or SMTP_USER_1/SMTP_PASS_1 (or legacy SMTP_USER/SMTP_PASS).",
    );
  }

  return accounts;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

function toBase64(content: Buffer | string): string {
  return Buffer.isBuffer(content)
    ? content.toString("base64")
    : Buffer.from(content, "utf-8").toString("base64");
}

async function sendViaResend(apiKey: string, opts: SendEmailOptions): Promise<{ messageId: string }> {
  const from =
    (await getRuntimeEnv("RESEND_FROM")) ||
    (await getRuntimeEnv("SMTP_FROM_1")) ||
    "SmartUp ERP <no-reply@smartuplearning.net>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      ...(opts.attachments?.length
        ? {
            attachments: opts.attachments.map((att) => ({
              filename: att.filename,
              content: toBase64(att.content),
            })),
          }
        : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Resend API error ${res.status}: ${errText.slice(0, 300)}`);
  }

  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return { messageId: json.id || `resend_${crypto.randomUUID()}` };
}

/**
 * Send an email via HTTP API (if `RESEND_API_KEY` is set) or automatic failover
 * across configured SMTP accounts using `worker-mailer`.
 */
export async function sendEmail(opts: SendEmailOptions): Promise<{ messageId: string }> {
  const resendApiKey = await getRuntimeEnv("RESEND_API_KEY");
  if (resendApiKey) {
    return sendViaResend(resendApiKey, opts);
  }

  const accounts = await loadSmtpAccounts();
  const errors: Array<{ user: string; error: string }> = [];

  for (const account of accounts) {
    try {
      const mailer = await WorkerMailer.connect({
        host: account.host,
        port: account.port,
        secure: account.port === 465,
        startTls: account.port !== 465,
        credentials: {
          username: account.user,
          password: account.pass,
        },
        authType: ["plain", "login"],
        socketTimeoutMs: 10000,
        responseTimeoutMs: 15000,
      });

      try {
        await mailer.send({
          from: parseAddress(account.from),
          to: opts.to,
          subject: opts.subject,
          html: opts.html,
          attachments: opts.attachments?.map((att) => ({
            filename: att.filename,
            content: toBase64(att.content),
            mimeType: att.contentType,
          })),
        });
      } finally {
        await mailer.close().catch(() => {});
      }

      const messageId = `wm_${crypto.randomUUID()}`;
      console.log(`[email] Sent to ${opts.to} via ${account.user} — messageId: ${messageId}`);
      return { messageId };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[email] Account ${account.user} failed for ${opts.to}: ${msg}`);
      errors.push({ user: account.user, error: msg });
    }
  }

  const detail = errors.map((e) => `${e.user}: ${e.error}`).join(" | ");
  throw new Error(
    `All ${accounts.length} SMTP account(s) failed to send to ${opts.to}. Details -> ${detail}`,
  );
}

/**
 * Fetch a Sales Invoice PDF from Frappe's print API.
 * Returns the PDF buffer, or null if fetch fails.
 */
export async function fetchInvoicePDF(invoiceId: string): Promise<Buffer | null> {
  const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL;
  const API_KEY = process.env.FRAPPE_API_KEY;
  const API_SECRET = process.env.FRAPPE_API_SECRET;

  if (!FRAPPE_URL || !API_KEY || !API_SECRET) return null;

  try {
    const url = `${FRAPPE_URL}/api/method/frappe.utils.print_format.download_pdf?doctype=Sales+Invoice&name=${encodeURIComponent(invoiceId)}&format=SmartUp+Invoice&no_letterhead=1`;
    const res = await fetch(url, {
      headers: { Authorization: `token ${API_KEY}:${API_SECRET}` },
      cache: "no-store",
    });

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.warn("[email] PDF fetch error:", err);
    return null;
  }
}

/**
 * Fetch a Payment Entry PDF from Frappe's print API.
 * Returns the PDF buffer, or null if fetch fails.
 */
export async function fetchPaymentEntryPDF(paymentEntryId: string): Promise<Buffer | null> {
  const FRAPPE_URL = process.env.NEXT_PUBLIC_FRAPPE_URL;
  const API_KEY = process.env.FRAPPE_API_KEY;
  const API_SECRET = process.env.FRAPPE_API_SECRET;

  if (!FRAPPE_URL || !API_KEY || !API_SECRET) return null;

  try {
    const url = `${FRAPPE_URL}/api/method/frappe.utils.print_format.download_pdf?doctype=Payment+Entry&name=${encodeURIComponent(paymentEntryId)}&no_letterhead=1`;
    const res = await fetch(url, {
      headers: { Authorization: `token ${API_KEY}:${API_SECRET}` },
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[email] PDF fetch failed for ${paymentEntryId}: ${res.status}`);
      return null;
    }

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.warn("[email] Payment Entry PDF fetch error:", err);
    return null;
  }
}
