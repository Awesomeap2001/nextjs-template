"use server";

import { APP_URL, ROUTES } from "@/constants";
import { sendPasswordResetEmail } from "@/services/email";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
} from "@/services/password-reset";
import { getUserByEmail, updateUserPassword } from "@/services/user";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/validations/auth";

export interface PasswordResetActionState {
  error?: string;
  success?: string;
}

/** Step 1: email a reset link. Response never reveals whether the email exists. */
export async function requestPasswordReset(
  _prev: PasswordResetActionState,
  formData: FormData,
): Promise<PasswordResetActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await getUserByEmail(parsed.data.email);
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
      console.error("[email] password-reset email failed", err);
    }
  }

  return {
    success: "If an account exists for that email, a reset link is on its way.",
  };
}

/** Step 2: validate the token and set the new password. */
export async function resetPassword(
  _prev: PasswordResetActionState,
  formData: FormData,
): Promise<PasswordResetActionState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const userId = await consumePasswordResetToken(parsed.data.token);
  if (!userId) {
    return { error: "This reset link is invalid or has expired." };
  }

  await updateUserPassword(userId, parsed.data.password);
  return { success: "Your password has been reset. You can now sign in." };
}
