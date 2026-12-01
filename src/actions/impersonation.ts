"use server";

import { redirect } from "next/navigation";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { adminActor, audit } from "@/server/audit";
import { auth } from "@/server/auth";
import { getAdminSession, requireAdmin } from "@/server/auth/admin";
import {
  clearImpersonation,
  startImpersonation,
} from "@/server/auth/impersonation";
import { getUserById } from "@/services/user";

export interface ImpersonationActionState {
  error?: string;
}

/** Start viewing the site as the given user (any signed-in admin). */
export async function impersonateUser(
  userId: string,
): Promise<ImpersonationActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "users.impersonate")) return { error: PERMISSION_DENIED };

  const user = await getUserById(userId);
  if (!user) return { error: "User not found" };

  await startImpersonation(
    { id: user.id, name: user.name, email: user.email, image: user.image },
    admin.id,
  );
  logger.info("Impersonation started", { adminId: admin.id, userId: user.id });
  await audit({
    action: "user.impersonate_start",
    actor: adminActor(admin),
    target: { type: "user", id: user.id, label: user.email },
  });
  redirect(ROUTES.home);
}

/** End impersonation: drop the minted user session, back to the admin panel. */
export async function stopImpersonation() {
  const session = await auth();
  // Guard: a regular user session must not be deletable through this action.
  if (!session?.user.impersonatedBy) redirect(ROUTES.home);

  await clearImpersonation();
  logger.info("Impersonation ended", {
    adminId: session.user.impersonatedBy,
    userId: session.user.id,
  });
  const admin = await getAdminSession();
  await audit({
    action: "user.impersonate_end",
    // The admin cookie normally survives impersonation; fall back to the claim if it expired meanwhile.
    actor: admin
      ? adminActor(admin)
      : { type: "admin", id: session.user.impersonatedBy, label: null },
    target: { type: "user", id: session.user.id, label: session.user.email },
  });
  redirect(ROUTES.adminUsers);
}
