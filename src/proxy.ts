import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE } from "@/constants";
import { buildContentSecurityPolicy, createNonce } from "@/lib/csp";
import { verifyAdminToken } from "@/server/auth/admin-token";

/**
 * Runs before every page request (and every `/admin` + `/api/admin` call):
 *
 * 1. **Admin gate** — an OPTIMISTIC check (fast redirects/401s, light `jose`
 *    verify, no DB). The real security boundary is the per-entry-point checks:
 *    the `(panel)` layout, server actions, and `withAdminHandler` all
 *    re-verify against the database.
 * 2. **CSP** — a fresh nonce per HTML response. Next.js reads it from the
 *    request's CSP header and applies it to its own scripts; the root layout
 *    passes it to the few inline scripts we render ourselves.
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

function isAdminPath(pathname: string) {
  return (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname.startsWith("/api/admin/")
  );
}

async function gateAdmin(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  if (token && (await verifyAdminToken(token))) return null;

  // API calls get a JSON 401 envelope — a client fetch can't follow a
  // redirect to an HTML login page.
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { success: false, message: "Unauthorized", data: null },
      { status: 401 },
    );
  }
  return NextResponse.redirect(new URL("/admin/login", req.url));
}

function withContentSecurityPolicy(req: NextRequest) {
  const nonce = createNonce();
  const policy = buildContentSecurityPolicy(nonce);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isAdminPath(pathname) && !PUBLIC_ADMIN_PATHS.has(pathname)) {
    const denied = await gateAdmin(req);
    if (denied) return denied;
  }

  // JSON responses render no document, so there's nothing for a CSP to protect.
  if (pathname.startsWith("/api/")) return NextResponse.next();

  return withContentSecurityPolicy(req);
}

export const config = {
  matcher: [
    // Admin gating must also cover prefetches, so these are matched unconditionally.
    "/admin/:path*",
    "/api/admin/:path*",
    // Every other page gets a CSP; prefetches and static assets don't need one.
    {
      source: "/((?!api/|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
