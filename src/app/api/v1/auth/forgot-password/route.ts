import { type NextRequest } from "next/server";

import { APP_URL, ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { sendPasswordResetEmail } from "@/services/email";
import { createPasswordResetToken } from "@/services/password-reset";
import { getUserByEmail } from "@/services/user";
import { forgotPasswordSchema } from "@/validations/auth";

/**
 * Email a password-reset link (the link opens the web reset page). Response
 * never reveals whether the email exists.
 */
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body: unknown = await req.json().catch(() => null);
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid input", parsed.error.flatten());
  }

  if (!(await allowAuthAttempt("password-reset", parsed.data.email))) {
    throw HttpError.tooManyRequests(RATE_LIMIT_MESSAGE);
  }

  const user = await getUserByEmail(parsed.data.email);
  // Only credential accounts (with a password) can reset; OAuth users have none.
  if (user?.passwordHash) {
    const token = await createPasswordResetToken(user.id);
    try {
      await sendPasswordResetEmail(user.email, {
        name: user.name ?? "there",
        resetUrl: `${APP_URL}${ROUTES.resetPassword}?token=${token}`,
      });
    } catch (err) {
      logger.warn("Password-reset email failed", err);
    }
  }

  return apiSuccess(
    null,
    "If an account exists for that email, a reset link is on its way.",
  );
});
