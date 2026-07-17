"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ADMIN_COOKIE, ADMIN_SESSION_MAX_AGE, ROUTES } from "@/constants";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { requireAdmin } from "@/server/auth/admin";
import { signAdminToken } from "@/server/auth/admin-token";
import { fakePasswordCheck, verifyPassword } from "@/server/auth/password";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import {
  anyAdminExists,
  createAdmin as createAdminRecord,
  deleteAdminById,
  getAdminByEmail,
  getAdminById,
  updateAdminPassword,
} from "@/services/admin";
import {
  adminLoginSchema,
  changeAdminPasswordSchema,
  newAdminSchema,
  type AdminLoginInput,
  type ChangeAdminPasswordInput,
  type NewAdminInput,
} from "@/validations/admin";

export interface AdminActionState {
  error?: string;
  success?: string;
}

async function setAdminCookie(admin: {
  id: string;
  email: string;
  role: string;
}) {
  const token = await signAdminToken(admin);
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

  await setAdminCookie({ id: admin.id, email: admin.email, role: admin.role });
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

  await setAdminCookie(admin);
  redirect(ROUTES.admin);
}

export async function adminLogout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect(ROUTES.adminLogin);
}

/** Create another admin (superadmin only). */
export async function createAdmin(
  input: NewAdminInput,
): Promise<AdminActionState> {
  const session = await requireAdmin();
  if (session.role !== "superadmin") {
    return { error: "Only a superadmin can create admins" };
  }

  const parsed = newAdminSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await getAdminByEmail(parsed.data.email);
  if (existing) return { error: "An admin with that email already exists" };

  await createAdminRecord(parsed.data);

  revalidatePath("/admin/admins");
  return { success: `Admin "${parsed.data.email}" created` };
}

/**
 * Change the signed-in admin's own password. Requires the current password, so
 * a hijacked open session can't lock the owner out. The admin cookie stays
 * valid — it carries `{ id, email, role }`, nothing derived from the password.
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
  logger.info("Admin password changed", { adminId: admin.id });

  return { success: "Password changed" };
}

export async function deleteAdmin(formData: FormData) {
  const current = await requireAdmin();

  // Deleting admins is a superadmin-only power (the UI hides the button for
  // plain admins; this is the server-side enforcement).
  if (current.role !== "superadmin") {
    logger.warn("Non-superadmin attempted admin deletion", {
      adminId: current.id,
    });
    return;
  }

  const raw = formData.get("id");
  const id = typeof raw === "string" ? raw : "";
  if (!id) return;

  // Don't let an admin delete their own account.
  if (id === current.id) return;

  await deleteAdminById(id);
  revalidatePath("/admin/admins");
}
