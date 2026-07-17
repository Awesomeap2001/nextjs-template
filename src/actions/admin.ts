"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  APP_URL,
  ROUTES,
} from "@/constants";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { sendPasswordResetEmail } from "@/services/email";
import {
  createAdminSession,
  deleteAdminSession,
  deleteAdminSessions,
} from "@/services/admin-session";
import {
  consumeAdminPasswordResetToken,
  createAdminPasswordResetToken,
} from "@/services/password-reset";
import { getAdminSession, requireAdmin } from "@/server/auth/admin";
import { signAdminToken } from "@/server/auth/admin-token";
import { fakePasswordCheck, verifyPassword } from "@/server/auth/password";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import {
  anyAdminExists,
  createAdmin as createAdminRecord,
  deleteAdminById,
  getAdminByEmail,
  getAdminById,
  isAdminEmailTaken,
  updateAdmin as updateAdminRecord,
  updateAdminPassword,
} from "@/services/admin";
import {
  adminCreateAdminSchema,
  adminLoginSchema,
  adminUpdateAdminSchema,
  changeAdminPasswordSchema,
  newAdminSchema,
  type AdminCreateAdminInput,
  type AdminLoginInput,
  type AdminUpdateAdminInput,
  type ChangeAdminPasswordInput,
  type NewAdminInput,
} from "@/validations/admin";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type ResetPasswordInput,
} from "@/validations/auth";

export interface AdminActionState {
  error?: string;
  success?: string;
}

/** Create a DB session for the admin and issue the cookie pointing at it. */
async function startAdminSession(admin: {
  id: string;
  email: string;
  role: string;
}) {
  const session = await createAdminSession(admin.id);
  if (!session) throw new Error("Could not create admin session");
  const token = await signAdminToken({ ...admin, sessionId: session.id });
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
}

/** Sign in an admin against the separate `admins` table. */
export async function adminLogin(
  input: AdminLoginInput,
): Promise<AdminActionState> {
  const parsed = adminLoginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (!(await allowAuthAttempt("admin-login", parsed.data.email))) {
    logger.warn("Admin login rate limited", { email: parsed.data.email });
    return { error: RATE_LIMIT_MESSAGE };
  }

  const admin = await getAdminByEmail(parsed.data.email);
  if (!admin) {
    // Equalize timing with the real-verify path (no email enumeration).
    fakePasswordCheck(parsed.data.password);
    return { error: "Invalid email or password" };
  }
  if (!verifyPassword(parsed.data.password, admin.passwordHash)) {
    return { error: "Invalid email or password" };
  }

  await startAdminSession({
    id: admin.id,
    email: admin.email,
    role: admin.role,
  });
  redirect(ROUTES.admin);
}

/**
 * Create the very first admin. Only works while the `admins` table is empty,
 * so it can't be abused to self-promote once the panel is set up.
 */
export async function bootstrapAdmin(
  input: NewAdminInput,
): Promise<AdminActionState> {
  if (await anyAdminExists()) {
    return { error: "An admin already exists. Please sign in." };
  }

  const parsed = newAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await createAdminRecord({ ...parsed.data, role: "superadmin" });
  if (!admin) return { error: "Could not create admin" };

  await startAdminSession(admin);
  redirect(ROUTES.admin);
}

/** Step 1: email an admin reset link. Never reveals whether the email exists. */
export async function requestAdminPasswordReset(
  input: ForgotPasswordInput,
): Promise<AdminActionState> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (!(await allowAuthAttempt("admin-password-reset", parsed.data.email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const admin = await getAdminByEmail(parsed.data.email);
  if (admin) {
    const token = await createAdminPasswordResetToken(admin.id);
    const resetUrl = `${APP_URL}${ROUTES.adminResetPassword}?token=${token}`;
    try {
      await sendPasswordResetEmail(admin.email, {
        name: admin.name,
        resetUrl,
      });
    } catch (err) {
      logger.warn("Admin password-reset email failed", err);
    }
  }

  return {
    success:
      "If an admin account exists for that email, a reset link is on its way.",
  };
}

/** Step 2: validate the token and set the new admin password. */
export async function resetAdminPassword(
  input: ResetPasswordInput,
): Promise<AdminActionState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Keyed by token, not email: slows down brute-forcing token values.
  if (
    !(await allowAuthAttempt(
      "admin-reset-confirm",
      parsed.data.token.slice(0, 16),
    ))
  ) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const adminId = await consumeAdminPasswordResetToken(parsed.data.token);
  if (!adminId) {
    return { error: "This reset link is invalid or has expired." };
  }

  await updateAdminPassword(adminId, parsed.data.password);
  // Kill every open session — a stolen one dies the moment the owner resets.
  await deleteAdminSessions(adminId);
  logger.info("Admin password reset via email link, sessions revoked", {
    adminId,
  });
  return { success: "Your password has been reset. You can now sign in." };
}

export async function adminLogout() {
  // Delete the DB row, not just the cookie — a copied token dies too.
  const session = await getAdminSession();
  if (session) await deleteAdminSession(session.sessionId);
  (await cookies()).delete(ADMIN_COOKIE);
  redirect(ROUTES.adminLogin);
}

/** Create another admin (superadmin only). */
export async function createAdmin(
  input: AdminCreateAdminInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();
  if (session.role !== "superadmin") {
    return { error: "Only a superadmin can create admins" };
  }

  const parsed = adminCreateAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (await isAdminEmailTaken(parsed.data.email)) {
    return { error: "An admin with that email already exists" };
  }

  await createAdminRecord(parsed.data);
  return { success: `Admin "${parsed.data.email}" created` };
}

/** Update an admin (superadmin only). Blank password keeps the current one. */
export async function updateAdmin(
  input: AdminUpdateAdminInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();
  if (session.role !== "superadmin") {
    return { error: "Only a superadmin can update admins" };
  }

  const parsed = adminUpdateAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const target = await getAdminById(parsed.data.id);
  if (!target) return { error: "Admin not found" };

  // Demoting yourself could lock the panel out of superadmins entirely.
  if (parsed.data.id === session.id && parsed.data.role !== session.role) {
    return { error: "You cannot change your own role" };
  }

  if (await isAdminEmailTaken(parsed.data.email, parsed.data.id)) {
    return { error: "An admin with that email already exists" };
  }

  let password: string | undefined;
  if (parsed.data.password) password = parsed.data.password;

  await updateAdminRecord(parsed.data.id, {
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    password,
  });

  // Password change revokes the target's sessions; when the target is the
  // caller, spare their current session so they aren't logged out mid-request.
  if (password) {
    await deleteAdminSessions(
      parsed.data.id,
      parsed.data.id === session.id ? session.sessionId : undefined,
    );
  }

  return { success: "Admin updated" };
}

/**
 * Change the signed-in admin's own password. Requires the current password, so
 * a hijacked open session can't lock the owner out. The version bump revokes
 * every session — including this one, so we re-issue the caller's cookie.
 */
export async function changeAdminPassword(
  input: ChangeAdminPasswordInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();

  const parsed = changeAdminPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await getAdminById(session.id);
  if (!admin) return { error: "Admin account not found" };

  if (!verifyPassword(parsed.data.currentPassword, admin.passwordHash)) {
    logger.warn("Admin password change rejected: wrong current password", {
      adminId: admin.id,
    });
    return { error: "Current password is incorrect" };
  }

  await updateAdminPassword(admin.id, parsed.data.newPassword);
  // Revoke everywhere except this session — the caller stays signed in.
  await deleteAdminSessions(admin.id, session.sessionId);
  logger.info("Admin password changed, other sessions revoked", {
    adminId: admin.id,
  });

  return { success: "Password changed. Other sessions have been signed out." };
}

export async function deleteAdmin(id: string): Promise<AdminActionState> {
  const current = await requireAdmin();

  if (current.role !== "superadmin") {
    logger.warn("Non-superadmin attempted admin deletion", {
      adminId: current.id,
    });
    return { error: "Only a superadmin can delete admins" };
  }

  if (id === current.id) {
    return { error: "You cannot delete your own account" };
  }

  const target = await getAdminById(id);
  if (!target) return { error: "Admin not found" };

  await deleteAdminById(id);
  logger.info("Admin deleted", { adminId: current.id, deletedId: id });
  return { success: `Admin "${target.email}" deleted` };
}
