"use server";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { logger } from "@/lib/logger";
import { adminActor, audit, diffFields } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import { notify } from "@/server/notifications";
import {
  adminUpdateUser as adminUpdateUserRecord,
  createUser,
  getUserById,
  isUserEmailTaken,
  setUserEmailVerified,
  setUsersEmailVerified,
  softDeleteUser,
  softDeleteUsers,
} from "@/services/user";
import { deleteUserSessions } from "@/services/user-session";
import {
  adminBulkUsersSchema,
  adminCreateUserSchema,
  adminUpdateUserSchema,
  type AdminBulkUsersInput,
  type AdminCreateUserInput,
  type AdminUpdateUserInput,
} from "@/validations/admin";

// Called via useMutation (not useActionState) — typed input, no FormData.
export interface AdminUserActionState {
  error?: string;
  success?: string;
}

export async function adminCreateUser(
  input: AdminCreateUserInput,
): Promise<AdminUserActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.manage")) return { error: PERMISSION_DENIED };

  const parsed = adminCreateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (await isUserEmailTaken(parsed.data.email)) {
    return { error: "A user with that email already exists" };
  }

  // Admin vouches for the address — no verification flow needed.
  const user = await createUser({ ...parsed.data, emailVerified: true });
  logger.info("Admin created user", { userId: user?.id });
  if (user) {
    await audit({
      action: "user.create",
      actor: adminActor(admin),
      target: { type: "user", id: user.id, label: user.email },
    });
  }
  return { success: `User "${parsed.data.email}" created` };
}

export async function adminUpdateUser(
  input: AdminUpdateUserInput,
): Promise<AdminUserActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.manage")) return { error: PERMISSION_DENIED };

  const parsed = adminUpdateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await getUserById(parsed.data.id);
  if (!user) return { error: "User not found" };

  if (await isUserEmailTaken(parsed.data.email, parsed.data.id)) {
    return { error: "A user with that email already exists" };
  }

  // Blank password = keep the current one.
  let password: string | undefined;
  if (parsed.data.password) password = parsed.data.password;

  await adminUpdateUserRecord(parsed.data.id, {
    name: parsed.data.name,
    email: parsed.data.email,
    dob: parsed.data.dob ?? null,
    password,
  });
  // A password set by an admin revokes the user's existing sessions.
  if (password) await deleteUserSessions(parsed.data.id);
  const changes = diffFields(
    user,
    { ...parsed.data, dob: parsed.data.dob ?? null },
    ["name", "email", "dob"],
  );
  await audit({
    action: "user.update",
    actor: adminActor(admin),
    target: { type: "user", id: user.id, label: user.email },
    metadata: { changes, ...(password && { passwordSet: true }) },
  });
  if (password) await notify(user.id, "security.admin_password_set");
  if (Object.keys(changes).length) {
    await notify(user.id, "account.updated_by_admin");
  }
  return { success: "User updated" };
}

// Soft delete — row stays (email reserved), user hidden and can't sign in.
export async function adminDeleteUser(
  id: string,
): Promise<AdminUserActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.manage")) return { error: PERMISSION_DENIED };

  const user = await getUserById(id);
  if (!user) return { error: "User not found" };

  await softDeleteUser(id);
  await deleteUserSessions(id);
  logger.info("Admin soft-deleted user", { adminId: admin.id, userId: id });
  await audit({
    action: "user.delete",
    actor: adminActor(admin),
    target: { type: "user", id, label: user.email },
  });
  return { success: `User "${user.email}" deleted` };
}

export async function adminSetUserVerified(
  id: string,
  verified: boolean,
): Promise<AdminUserActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.manage")) return { error: PERMISSION_DENIED };

  const user = await getUserById(id);
  if (!user) return { error: "User not found" };

  await setUserEmailVerified(id, verified);
  await audit({
    action: verified ? "user.verify" : "user.unverify",
    actor: adminActor(admin),
    target: { type: "user", id, label: user.email },
  });
  return {
    success: verified ? "User marked as verified" : "User marked as unverified",
  };
}

const BULK_AUDIT_ACTION = {
  delete: "user.delete",
  verify: "user.verify",
  unverify: "user.unverify",
} as const;

const BULK_VERB = {
  delete: "deleted",
  verify: "marked verified",
  unverify: "marked unverified",
} as const;

export async function adminBulkUpdateUsers(
  input: AdminBulkUsersInput,
): Promise<AdminUserActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.manage")) return { error: PERMISSION_DENIED };

  const parsed = adminBulkUsersSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { ids, action } = parsed.data;
  const changed =
    action === "delete"
      ? await softDeleteUsers(ids)
      : await setUsersEmailVerified(ids, action === "verify");

  // One entry per user so each user's activity history stays complete.
  for (const user of changed) {
    if (action === "delete") await deleteUserSessions(user.id);
    await audit({
      action: BULK_AUDIT_ACTION[action],
      actor: adminActor(admin),
      target: { type: "user", id: user.id, label: user.email },
      metadata: { bulk: true },
    });
  }
  logger.info("Admin bulk-updated users", {
    adminId: admin.id,
    action,
    requested: ids.length,
    changed: changed.length,
  });

  const n = changed.length;
  const skipped = ids.length - n;
  return {
    success:
      `${n} ${n === 1 ? "user" : "users"} ${BULK_VERB[action]}` +
      (skipped ? ` (${skipped} already up to date)` : ""),
  };
}
