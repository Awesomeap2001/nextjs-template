import { APP_NAME, APP_URL } from "@/constants";

import { emailLayout, escapeHtml } from "./layout";
import type { EmailContent } from "./types";

/**
 * Welcome email sent right after a user signs up. When `verifyUrl` is passed
 * the primary button verifies the address instead of just opening the app.
 */
export function welcomeEmail({
  name,
  verifyUrl,
}: {
  name: string;
  verifyUrl?: string;
}): EmailContent {
  const safeName = escapeHtml(name);
  const subject = `Welcome to ${APP_NAME}`;
  const cta = verifyUrl
    ? `<a href="${verifyUrl}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;">Verify email</a>
    <p style="margin:24px 0 0;color:#71717a;font-size:12px;">The verification link expires in 24 hours.</p>`
    : `<a href="${APP_URL}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;">Open ${APP_NAME}</a>`;
  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 12px;">Thanks for creating an account with ${APP_NAME} — we're glad you're here.</p>
    <p style="margin:0 0 24px;">${verifyUrl ? "Confirm your email address to finish setting up your account." : "You can sign in any time and start using the app."}</p>
    ${cta}
  `;
  const text = verifyUrl
    ? `Hi ${name},\n\nThanks for creating an account with ${APP_NAME}. Verify your email: ${verifyUrl}\n\nThe link expires in 24 hours.`
    : `Hi ${name},\n\nThanks for creating an account with ${APP_NAME}. Sign in to get started: ${APP_URL}`;

  return { subject, html: emailLayout({ heading: subject, body }), text };
}
