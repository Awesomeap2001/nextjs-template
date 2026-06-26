import { APP_NAME } from "@/constants";

import { emailLayout, escapeHtml } from "./layout";
import type { EmailContent } from "./types";

/**
 * Password-reset email. Wire `sendPasswordResetEmail` into a reset flow when
 * you add one — `resetUrl` should contain a single-use token.
 */
export function passwordResetEmail({
  name,
  resetUrl,
}: {
  name: string;
  resetUrl: string;
}): EmailContent {
  const safeName = escapeHtml(name);
  const subject = `Reset your ${APP_NAME} password`;
  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 12px;">We received a request to reset your password. Choose a new one with the button below. If you didn't request this, you can safely ignore this email.</p>
    <a href="${resetUrl}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;">Reset password</a>
    <p style="margin:24px 0 0;color:#71717a;font-size:12px;">This link expires in 1 hour.</p>
  `;
  const text = `Hi ${name},\n\nReset your password: ${resetUrl}\n\nIf you didn't request this, ignore this email.`;

  return { subject, html: emailLayout({ heading: subject, body }), text };
}
