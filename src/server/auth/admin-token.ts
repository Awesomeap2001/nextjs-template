// Import jose subpaths (not the barrel) so the proxy bundle doesn't pull in the
// JWE/CompressionStream code path we never use.
import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

import { env } from "@/lib/env";

/**
 * Admin session token (signed JWT via `jose`).
 *
 * Kept free of database imports so it stays a light dependency for `proxy.ts`,
 * which verifies the token on every `/admin/*` request. Password hashing and DB
 * lookups live elsewhere.
 */

const secret = new TextEncoder().encode(
  env.AUTH_SECRET ?? "development-admin-secret-change-me",
);

export interface AdminTokenPayload {
  id: string;
  email: string;
  role: string;
}

export async function signAdminToken(
  payload: AdminTokenPayload,
): Promise<string> {
  return new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyAdminToken(
  token: string,
): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub || typeof payload.email !== "string") return null;
    return {
      id: payload.sub,
      email: payload.email,
      role: typeof payload.role === "string" ? payload.role : "admin",
    };
  } catch {
    return null;
  }
}
