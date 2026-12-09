import "server-only";
import nodemailer from "nodemailer";
import { env } from "./env";

/**
 * Emails the team about a new request, when SMTP is set up (SMTP_HOST, MAIL_FROM, NOTIFY_EMAIL_TO).
 * Never throws: the request is already saved, and the admin inbox shows it either way.
 */
export async function notifyTeam(subject: string, lines: [string, string | null | undefined][]): Promise<void> {
  const e = env();
  if (!e.SMTP_HOST || !e.MAIL_FROM || !e.NOTIFY_EMAIL_TO) return;
  try {
    const transport = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      secure: e.SMTP_PORT === 465,
      auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS ?? "" } : undefined,
    });
    const text = lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
    await transport.sendMail({ from: e.MAIL_FROM, to: e.NOTIFY_EMAIL_TO, subject, text });
  } catch (err) {
    console.error("[mail] could not send the notification:", err instanceof Error ? err.message : err);
  }
}
