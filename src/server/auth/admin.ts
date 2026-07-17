import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ADMIN_COOKIE } from "@/constants";
import { getAdminById } from "@/services/admin";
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

    // Revocation check: a valid signature isn't enough — the admin row must
    // still exist. Otherwise a deleted admin's cookie stays usable until it
    // expires. Role is read from the DB, not the token, so demotions apply
    // immediately instead of at re-login.
    const admin = await getAdminById(payload.id);
    if (!admin) return null;

    return { id: admin.id, email: admin.email, role: admin.role };
  },
);

/** Use in admin server components/actions to enforce an authenticated admin. */
export async function requireAdmin(): Promise<AdminTokenPayload> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return admin;
}
