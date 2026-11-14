import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

type SendEmailParams = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure =
    String(process.env.SMTP_SECURE || "").toLowerCase() === "true" ||
    port === 465;

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) return null;

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  return cachedTransporter;
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: SendEmailParams) {
  const transporter = getTransporter();

  if (!transporter) {
    console.log("\n--- EMAIL (dev fallback) ---");
    console.log("To:", to);
    if (replyTo) console.log("Reply-To:", replyTo);
    console.log("Subject:", subject);
    console.log(text);
    console.log("--- END EMAIL ---\n");
    return;
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER;

  await transporter.sendMail({ from, to, subject, text, html, replyTo });
}
