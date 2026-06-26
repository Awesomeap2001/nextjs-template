import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE } from "@/constants";
import { verifyAdminToken } from "@/server/auth/admin-token";

/**
 * Gate every `/admin/*` request. `/admin/login` is public so admins can
 * authenticate. The admin layout re-checks the session server-side too — this
 * is defense in depth, not the only gate.
 *
 * This is Next.js's `proxy` convention (the renamed `middleware`, since Next
 * 16). It runs on the Node.js runtime before the route is handled.
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") return NextResponse.next();

  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const session = token ? await verifyAdminToken(token) : null;

  if (!session) {
    const loginUrl = new URL("/admin/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
