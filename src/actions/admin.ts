"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  ADMIN_COOKIE,
  ADMIN_SESSION_MAX_AGE,
  ROUTES,
} from "@/constants";
import { env } from "@/lib/env";
import { requireAdmin } from "@/server/auth/admin";
import { signAdminToken } from "@/server/auth/admin-token";
import { verifyPassword } from "@/server/auth/password";
import {
  anyAdminExists,
  createAdmin as createAdminRecord,
  deleteAdminById,
  getAdminByEmail,
} from "@/services/admin";
import { adminLoginSchema, newAdminSchema } from "@/validations/admin";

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
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = adminLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const admin = await getAdminByEmail(parsed.data.email);
  if (!admin || !verifyPassword(parsed.data.password, admin.passwordHash)) {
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
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (await anyAdminExists()) {
    return { error: "An admin already exists. Please sign in." };
  }

  const parsed = newAdminSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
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

/** Create another admin (requires an authenticated admin). */
export async function createAdmin(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireAdmin();

  const parsed = newAdminSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const existing = await getAdminByEmail(parsed.data.email);
  if (existing) return { error: "An admin with that email already exists" };

  await createAdminRecord(parsed.data);

  revalidatePath("/admin/admins");
  return { success: `Admin "${parsed.data.email}" created` };
}

export async function deleteAdmin(formData: FormData) {
  const current = await requireAdmin();
  const raw = formData.get("id");
  const id = typeof raw === "string" ? raw : "";
  if (!id) return;

  // Don't let an admin delete their own account.
  if (id === current.id) return;

  await deleteAdminById(id);
  revalidatePath("/admin/admins");
}
