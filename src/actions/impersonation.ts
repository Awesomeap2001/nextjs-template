"use server";

import { redirect } from "next/navigation";

import { ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { auth } from "@/server/auth";
import { requireAdmin } from "@/server/auth/admin";
import {
  clearImpersonation,
  startImpersonation,
} from "@/server/auth/impersonation";
import { getUserById } from "@/services/user";

export interface ImpersonationActionState {
  error?: string;
}

/** Start viewing the site as the given user (superadmin only). */
export async function impersonateUser(
  userId: string,
): Promise<ImpersonationActionState> {
  const admin = await requireAdmin();
  if (admin.role !== "superadmin") {
    return { error: "Only a superadmin can impersonate users" };
  }

  const user = await getUserById(userId);
  if (!user) return { error: "User not found" };

  await startImpersonation(
    { id: user.id, name: user.name, email: user.email, image: user.image },
    admin.id,
  );
  logger.info("Impersonation started", { adminId: admin.id, userId: user.id });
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
  redirect(ROUTES.adminUsers);
}
