"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { auth, signOut, updateSession } from "@/server/auth";
import { verifyPassword } from "@/server/auth/password";
import {
  deleteUser,
  getUserById,
  updateUserName,
  updateUserPassword,
} from "@/services/user";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "@/validations/profile";

export interface ProfileActionState {
  error?: string;
  success?: string;
}

/** Update the signed-in user's display name. */
export async function updateProfile(
  _prev: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };

  const parsed = updateProfileSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await updateUserName(session.user.id, parsed.data.name);
  // Refresh the JWT so the header (and any `auth()` reader) shows the new name.
  await updateSession({ user: { name: parsed.data.name } });
  // Header lives in the shared layout, so revalidate the layout, not just /profile.
  revalidatePath("/", "layout");
  return { success: "Profile updated" };
}

/** Change the signed-in user's password (credentials accounts only). */
export async function changePassword(
  _prev: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await getUserById(session.user.id);
  if (!user?.passwordHash) {
    return { error: "Password change isn't available for this account." };
  }
  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return { error: "Current password is incorrect" };
  }

  await updateUserPassword(user.id, parsed.data.newPassword);
  return { success: "Password changed" };
}

/** Permanently delete the signed-in user's account, then sign them out. */
export async function deleteAccount(): Promise<void> {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);

  await deleteUser(session.user.id);
  await signOut({ redirectTo: ROUTES.home });
}
