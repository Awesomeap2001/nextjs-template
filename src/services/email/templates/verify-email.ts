import { APP_NAME } from "@/constants";

import { emailLayout, escapeHtml } from "./layout";
import type { EmailContent } from "./types";

/** Standalone verification email (resend flow — sign-up uses the welcome email). */
export function verifyEmailEmail({
  name,
  verifyUrl,
}: {
  name: string;
  verifyUrl: string;
}): EmailContent {
  const safeName = escapeHtml(name);
  const subject = `Verify your ${APP_NAME} email`;
  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 12px;">Confirm this email address for your ${APP_NAME} account with the button below. If you didn't request this, you can safely ignore this email.</p>
    <a href="${verifyUrl}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;">Verify email</a>
    <p style="margin:24px 0 0;color:#71717a;font-size:12px;">This link expires in 24 hours.</p>
  `;
  const text = `Hi ${name},\n\nVerify your email: ${verifyUrl}\n\nIf you didn't request this, ignore this email.`;

  return { subject, html: emailLayout({ heading: subject, body }), text };
}
