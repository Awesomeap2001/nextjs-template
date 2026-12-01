import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ADMIN_COOKIE, ROUTES } from "@/constants";
import { can, type AdminPermission } from "@/constants/rbac";
import { getValidAdminSession } from "@/services/admin-session";
import { verifyAdminToken, type AdminTokenPayload } from "./admin-token";

/**
 * Read + verify the current admin session from the cookie. Returns null when
 * there is no valid admin session. Cached per-request (`cache()`), so the
 * token verify + DB lookup run at most once per request no matter how many
 * layers call this.
 *
 * NOTE: this file hits the DB — never import it from `proxy.ts` (the proxy
 * does the light token-only check via `admin-token.ts`).
 */
export const getAdminSession = cache(
  async (): Promise<AdminTokenPayload | null> => {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token) return null;

    const payload = await verifyAdminToken(token);
    if (!payload) return null;

    // The signature only proves WE issued the token; the session row is the
    // source of truth. Deleted row (logout, password change, revocation) or
    // deleted admin (cascade) → no session. Role comes from the DB, so
    // demotions apply immediately.
    const admin = await getValidAdminSession(payload.sessionId);
    if (admin?.id !== payload.id) return null;

    return {
      id: admin.id,
      email: admin.email,
      role: admin.role,
      sessionId: payload.sessionId,
    };
  },
);

/** Use in admin server components/actions to enforce an authenticated admin. */
export async function requireAdmin(): Promise<AdminTokenPayload> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** Page gate: admins without the permission land on the dashboard. */
export async function requirePermission(
  permission: AdminPermission,
): Promise<AdminTokenPayload> {
  const admin = await requireAdmin();
  if (!can(admin, permission)) redirect(ROUTES.admin);
  return admin;
}
