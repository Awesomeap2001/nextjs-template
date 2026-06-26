import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ADMIN_COOKIE } from "@/constants";
import { verifyAdminToken, type AdminTokenPayload } from "./admin-token";

/**
 * Read + verify the current admin session from the cookie. Returns null when
 * there is no valid admin session. Cached per-request.
 */
export const getAdminSession = cache(
  async (): Promise<AdminTokenPayload | null> => {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token) return null;
    return verifyAdminToken(token);
  },
);

/** Use in admin server components/actions to enforce an authenticated admin. */
export async function requireAdmin(): Promise<AdminTokenPayload> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");
  return admin;
}
