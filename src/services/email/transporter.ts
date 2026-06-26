import nodemailer, { type Transporter } from "nodemailer";

import { env } from "@/lib/env";

/** True when the required SMTP settings are present. */
export function isEmailConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
}

// Cache the transport across HMR reloads in dev (same trick as the DB client).
const globalForEmail = globalThis as unknown as {
  transporter?: Transporter;
};

/**
 * Lazily create (and cache) the nodemailer transport. Returns `null` when SMTP
 * isn't configured, so callers can no-op instead of crashing.
 */
export function getTransporter(): Transporter | null {
  if (!isEmailConfigured()) return null;

  const transporter =
    globalForEmail.transporter ??
    nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465, // 465 = implicit TLS; otherwise STARTTLS
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    });

  if (env.NODE_ENV !== "production") globalForEmail.transporter = transporter;
  return transporter;
}
