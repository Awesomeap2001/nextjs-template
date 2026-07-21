"use server";

import { APP_URL, ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { auth } from "@/server/auth";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { sendVerifyEmailEmail } from "@/services/email";
import { createEmailVerificationToken } from "@/services/email-verification";
import { getUserById } from "@/services/user";

export interface VerificationActionState {
  error?: string;
  success?: string;
}

/** Re-send the verification link to the signed-in user's email. */
export async function resendVerificationEmail(): Promise<VerificationActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };

  const user = await getUserById(session.user.id);
  if (!user) return { error: "Account not found." };
  if (user.emailVerified) return { error: "Your email is already verified." };

  if (!(await allowAuthAttempt("verify-resend", user.email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const token = await createEmailVerificationToken(user.id);
  const verifyUrl = `${APP_URL}${ROUTES.verifyEmail}?token=${token}`;
  try {
    await sendVerifyEmailEmail(user.email, {
      name: user.name ?? "there",
      verifyUrl,
    });
  } catch (err) {
    logger.warn("Verification email failed", err);
    return { error: "Could not send the email. Please try again later." };
  }

  return { success: `Verification link sent to ${user.email}.` };
}
