// Import jose subpaths (not the barrel) so the edge middleware bundle doesn't
// pull in the JWE/CompressionStream code path we never use.
import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

import { env } from "@/lib/env";

/**
 * Edge-safe admin session token (signed JWT via `jose`).
 *
 * This file must stay free of Node-only APIs and database imports so it can be
 * used from `middleware.ts` (edge runtime). Password hashing and DB lookups
 * live elsewhere.
 */

const secret = new TextEncoder().encode(
  env.AUTH_SECRET ?? "development-admin-secret-change-me",
);

export interface AdminTokenPayload {
  id: string;
  email: string;
  role: string;
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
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
