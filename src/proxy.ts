import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE } from "@/constants";
import { verifyAdminToken } from "@/server/auth/admin-token";

/**
 * Gate every `/admin/*` page and `/api/admin/*` API request. `/admin/login`
 * is public so admins can authenticate. This is an OPTIMISTIC check (fast
 * redirects/401s, light `jose` verify, no DB) — the real security boundary
 * is the per-entry-point checks: the `(panel)` layout, server actions, and
 * `withAdminHandler` on API routes all re-verify against the database.
 *
 * This is Next.js's `proxy` convention (the renamed `middleware`, since Next
 * 16). It runs on the Node.js runtime before the route is handled.
 */
// Admin routes reachable without a session (login + password recovery).
const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
]);

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_ADMIN_PATHS.has(pathname)) return NextResponse.next();

  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const session = token ? await verifyAdminToken(token) : null;

  if (!session) {
    // API calls get a JSON 401 envelope — a client fetch can't follow a
    // redirect to an HTML login page.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Unauthorized", data: null },
        { status: 401 },
      );
    }
    const loginUrl = new URL("/admin/login", req.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
