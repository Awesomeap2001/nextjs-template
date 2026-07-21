import { env } from "@/lib/env";

import { passwordResetEmail } from "./templates/password-reset";
import type { EmailContent } from "./templates/types";
import { verifyEmailEmail } from "./templates/verify-email";
import { welcomeEmail } from "./templates/welcome";
import { getTransporter, isEmailConfigured } from "./transporter";

interface SendEmailArgs extends EmailContent {
  to: string | string[];
}

/**
 * Low-level send. No-ops with a warning when SMTP isn't configured so flows
 * like sign-up don't fail in local dev without an SMTP server.
 */
export async function sendEmail({ to, subject, html, text }: SendEmailArgs) {
  const transporter = getTransporter();
  if (!transporter) {
    const recipients = Array.isArray(to) ? to.join(", ") : to;
    console.warn(
      `[email] SMTP not configured — skipped "${subject}" → ${recipients}`,
    );
    return;
  }

  await transporter.sendMail({
    from: env.SMTP_FROM ?? env.SMTP_USER,
    to,
    subject,
    html,
    text,
  });
}

/** Welcome email sent after a user signs up (verify button when `verifyUrl` set). */
export async function sendWelcomeEmail(
  to: string,
  args: { name: string; verifyUrl?: string },
) {
  await sendEmail({ to, ...welcomeEmail(args) });
}

/** Email-verification link (resend flow). */
export async function sendVerifyEmailEmail(
  to: string,
  args: { name: string; verifyUrl: string },
) {
  await sendEmail({ to, ...verifyEmailEmail(args) });
}

/** Password-reset email (wire into a reset flow when you add one). */
export async function sendPasswordResetEmail(
  to: string,
  args: { name: string; resetUrl: string },
) {
  await sendEmail({ to, ...passwordResetEmail(args) });
}

export { isEmailConfigured };
