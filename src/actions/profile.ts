"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { auth, signOut, updateSession } from "@/server/auth";
import { verifyPassword } from "@/server/auth/password";
import {
  deleteUser,
  getUserById,
  updateUserPassword,
  updateUserProfile,
} from "@/services/user";
import { deleteUserSessions } from "@/services/user-session";
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordInput,
  type UpdateProfileInput,
} from "@/validations/profile";

export interface ProfileActionState {
  error?: string;
  success?: string;
}

/** Update the signed-in user's display name and date of birth. */
export async function updateProfile(
  input: UpdateProfileInput,
): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await updateUserProfile(session.user.id, {
    name: parsed.data.name,
    dob: parsed.data.dob ?? null,
  });
  // Refresh the JWT so the header (and any `auth()` reader) shows the new name.
  await updateSession({ user: { name: parsed.data.name } });
  // Header lives in the shared layout, so revalidate the layout, not just /profile.
  revalidatePath("/", "layout");
  return { success: "Profile updated" };
}

/** Change the signed-in user's password (credentials accounts only). */
export async function changePassword(
  input: ChangePasswordInput,
): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };
  if (session.user.impersonatedBy) {
    return { error: "Not available while impersonating this user." };
  }

  const parsed = changePasswordSchema.safeParse(input);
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
  // Revoke everywhere except this session — the caller stays signed in.
  await deleteUserSessions(user.id, session.sessionId);
  return { success: "Password changed. Other devices have been signed out." };
}

/** Revoke the user's sessions on every device except this one. */
export async function signOutOtherDevices(): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user) return { error: "You are not signed in." };
  if (session.user.impersonatedBy) {
    return { error: "Not available while impersonating this user." };
  }

  await deleteUserSessions(session.user.id, session.sessionId);
  return { success: "Signed out on all other devices." };
}

/** Permanently delete the signed-in user's account, then sign them out. */
export async function deleteAccount(): Promise<void> {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);
  // Impersonation is view-as, not act-as — never destructive.
  if (session.user.impersonatedBy) redirect(ROUTES.profile);

  await deleteUser(session.user.id);
  await signOut({ redirectTo: ROUTES.home });
}
