"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { audit, diffFields, userActor } from "@/server/audit";
import { auth, signOut, updateSession } from "@/server/auth";
import { notify } from "@/server/notifications";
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

  const before = await getUserById(session.user.id);
  const next = { name: parsed.data.name, dob: parsed.data.dob ?? null };
  await updateUserProfile(session.user.id, next);
  if (before) {
    await audit({
      action: "user.profile_update",
      actor: userActor(session.user),
      target: { type: "user", id: before.id, label: before.email },
      metadata: { changes: diffFields(before, next, ["name", "dob"]) },
    });
  }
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
  await audit({
    action: "user.password_change",
    actor: userActor(session.user),
    target: { type: "user", id: user.id, label: user.email },
  });
  await notify(user.id, "security.password_changed");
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
  await audit({
    action: "user.sessions_revoke_others",
    actor: userActor(session.user),
    target: {
      type: "user",
      id: session.user.id,
      label: session.user.email,
    },
  });
  await notify(session.user.id, "security.sessions_revoked");
  return { success: "Signed out on all other devices." };
}

/** Permanently delete the signed-in user's account, then sign them out. */
export async function deleteAccount(): Promise<void> {
  const session = await auth();
  if (!session?.user) redirect(ROUTES.signIn);
  // Impersonation is view-as, not act-as — never destructive.
  if (session.user.impersonatedBy) redirect(ROUTES.profile);

  await deleteUser(session.user.id);
  await audit({
    action: "user.account_delete",
    actor: userActor(session.user),
    target: {
      type: "user",
      id: session.user.id,
      label: session.user.email,
    },
  });
  await signOut({ redirectTo: ROUTES.home });
}
