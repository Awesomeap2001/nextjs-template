import { cookies } from "next/headers";
import { encode } from "next-auth/jwt";

import { IMPERSONATION_MAX_AGE } from "@/constants";
import { env } from "@/lib/env";

/**
 * Admin→user impersonation: mints a real NextAuth session cookie for the
 * target user, alongside the (separate) admin cookie — so the admin session
 * survives and "exit" is just deleting this cookie.
 */

// NextAuth derives the JWT salt from the cookie name — they must match, or
// `auth()` silently treats the session as invalid.
function sessionCookieName() {
  return env.NODE_ENV === "production"
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";
}

function getSecret(): string {
  // No fallback here: NextAuth itself refuses to run without AUTH_SECRET, and
  // encoding with a different secret than it verifies with would fail silently.
  if (!env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET is required for impersonation");
  }
  return env.AUTH_SECRET;
}

export async function startImpersonation(
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  },
  adminId: string,
) {
  const cookieName = sessionCookieName();
  const token = await encode({
    token: {
      sub: user.id,
      name: user.name,
      email: user.email,
      picture: user.image,
      impersonatedBy: adminId,
    },
    secret: getSecret(),
    salt: cookieName,
    maxAge: IMPERSONATION_MAX_AGE,
  });

  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: IMPERSONATION_MAX_AGE,
  });
}

export async function clearImpersonation() {
  (await cookies()).delete(sessionCookieName());
}
