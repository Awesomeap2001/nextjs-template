"use server";

import { APP_URL, ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { anonymousActor, audit, userActor } from "@/server/audit";
import { notify } from "@/server/notifications";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { sendPasswordResetEmail } from "@/services/email";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
} from "@/services/password-reset";
import {
  getUserByEmail,
  getUserById,
  updateUserPassword,
} from "@/services/user";
import { deleteUserSessions } from "@/services/user-session";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/validations/auth";

export interface PasswordResetActionState {
  error?: string;
  success?: string;
}

/** Step 1: email a reset link. Response never reveals whether the email exists. */
export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<PasswordResetActionState> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Limit reset requests per email/IP — otherwise this endpoint is a free
  // email-spam cannon aimed at any address the attacker types in.
  if (!(await allowAuthAttempt("password-reset", parsed.data.email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const user = await getUserByEmail(parsed.data.email);
  await audit({
    action: "user.password_reset_request",
    actor: anonymousActor(parsed.data.email),
    target: user ? { type: "user", id: user.id, label: user.email } : undefined,
    metadata: { accountFound: !!user?.passwordHash },
  });
  // Only credential accounts (with a password) can reset; OAuth users have none.
  if (user?.passwordHash) {
    const token = await createPasswordResetToken(user.id);
    const resetUrl = `${APP_URL}${ROUTES.resetPassword}?token=${token}`;
    try {
      await sendPasswordResetEmail(user.email, {
        name: user.name ?? "there",
        resetUrl,
      });
    } catch (err) {
      logger.warn("Password-reset email failed", err);
    }
  }

  return {
    success: "If an account exists for that email, a reset link is on its way.",
  };
}

/** Step 2: validate the token and set the new password. */
export async function resetPassword(
  input: ResetPasswordInput,
): Promise<PasswordResetActionState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Keyed by token, not email: slows down brute-forcing token values.
  if (
    !(await allowAuthAttempt("reset-confirm", parsed.data.token.slice(0, 16)))
  ) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const userId = await consumePasswordResetToken(parsed.data.token);
  if (!userId) {
    return { error: "This reset link is invalid or has expired." };
  }

  await updateUserPassword(userId, parsed.data.password);
  // Kill every open session — a stolen one dies the moment the owner resets.
  await deleteUserSessions(userId);
  const user = await getUserById(userId);
  await audit({
    action: "user.password_reset",
    actor: userActor({ id: userId, email: user?.email }),
    target: { type: "user", id: userId, label: user?.email },
  });
  await notify(userId, "security.password_reset");
  return { success: "Your password has been reset. You can now sign in." };
}
