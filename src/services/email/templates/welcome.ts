import { APP_NAME, APP_URL } from "@/constants";

import { emailLayout, escapeHtml } from "./layout";
import type { EmailContent } from "./types";

/** Welcome email sent right after a user signs up. */
export function welcomeEmail({ name }: { name: string }): EmailContent {
  const safeName = escapeHtml(name);
  const subject = `Welcome to ${APP_NAME}`;
  const body = `
    <p style="margin:0 0 12px;">Hi ${safeName},</p>
    <p style="margin:0 0 12px;">Thanks for creating an account with ${APP_NAME} — we're glad you're here.</p>
    <p style="margin:0 0 24px;">You can sign in any time and start using the app.</p>
    <a href="${APP_URL}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;">Open ${APP_NAME}</a>
  `;
  const text = `Hi ${name},\n\nThanks for creating an account with ${APP_NAME}. Sign in to get started: ${APP_URL}`;

  return { subject, html: emailLayout({ heading: subject, body }), text };
}
