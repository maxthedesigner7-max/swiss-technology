import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

/**
 * Outgoing email over SMTP (the cPanel host's own mail server works).
 *
 * Off until these are set in the server's .env:
 *   SMTP_HOST   e.g. mail.swisstechnology.ae
 *   SMTP_PORT   465 (SSL, default) or 587 (STARTTLS)
 *   SMTP_USER   the full mailbox address, e.g. orders@swisstechnology.ae
 *   SMTP_PASS   that mailbox's password
 *   MAIL_FROM   optional display sender, default "Swiss Technology <SMTP_USER>"
 *   MAIL_REPLY_TO optional reply-to address (e.g. the store's main inbox)
 */

type SmtpConfig = { host: string; port: number; user: string; pass: string; from: string; replyTo?: string };

function smtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 465;
  const from = process.env.MAIL_FROM?.trim() || `Swiss Technology <${user}>`;
  const replyTo = process.env.MAIL_REPLY_TO?.trim() || undefined;
  return { host, port, user, pass, from, replyTo };
}

export function mailConfigured(): boolean {
  return smtpConfig() !== null;
}

let transporter: Transporter | null = null;

function transport(config: SmtpConfig): Transporter {
  transporter ??= nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return transporter;
}

export type OutgoingMail = { to: string; subject: string; text: string; html?: string };

/** Sends one email. Returns false (and logs) instead of throwing, so callers never fail on mail. */
export async function sendMail(mail: OutgoingMail): Promise<boolean> {
  const config = smtpConfig();
  if (!config) return false;
  try {
    await transport(config).sendMail({ from: config.from, replyTo: config.replyTo, ...mail });
    return true;
  } catch (error) {
    console.error("[mail] could not send", { to: mail.to, subject: mail.subject, error });
    return false;
  }
}
