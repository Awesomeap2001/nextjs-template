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

let cachedSecret: Uint8Array | null = null;

/**
 * Resolve the signing secret lazily (first sign/verify, not module load) so
 * builds without runtime secrets still compile. Production REFUSES to run on
 * the known development fallback — env validation enforces this too, but
 * `SKIP_ENV_VALIDATION=1` (common in Docker builds) bypasses it, and a known
 * secret means anyone can forge an admin session.
 *
 * Exported for the other jose-signed tokens (`api-token.ts`); distinct
 * `purpose` claims keep the token types from ever verifying as each other.
 */
export function getSigningSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  const raw = env.AUTH_SECRET;
  if (!raw) {
    if (env.NODE_ENV === "production") {
      throw new Error(
        "AUTH_SECRET must be set in production — refusing to sign/verify admin sessions with the development fallback secret.",
      );
    }
    cachedSecret = new TextEncoder().encode(
      "development-admin-secret-change-me",
    );
    return cachedSecret;
  }
  cachedSecret = new TextEncoder().encode(raw);
  return cachedSecret;
}

export interface AdminTokenPayload {
  id: string;
  email: string;
  role: string;
  /** Points at an `admin_session` row — the row is the source of truth. */
  sessionId: string;
}

export async function signAdminToken(
  payload: AdminTokenPayload,
): Promise<string> {
  return new SignJWT({
    email: payload.email,
    role: payload.role,
    sid: payload.sessionId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSigningSecret());
}

/**
 * Short-lived "password accepted, TOTP code pending" token set as its own
 * cookie during 2FA login. Deliberately NOT a session: no `sid`, and the
 * `purpose` claim keeps it from ever verifying as one (and vice versa).
 */
export async function signAdminPendingToken(adminId: string): Promise<string> {
  return new SignJWT({ purpose: "admin-2fa" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(getSigningSecret());
}

/** Returns the admin id awaiting a TOTP code, or null. */
export async function verifyAdminPendingToken(
  token: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningSecret(), {
      algorithms: ["HS256"],
    });
    if (payload.purpose !== "admin-2fa" || !payload.sub) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export async function verifyAdminToken(
  token: string,
): Promise<AdminTokenPayload | null> {
  try {
    // Pin the algorithm — never trust the one the token itself claims.
    const { payload } = await jwtVerify(token, getSigningSecret(), {
      algorithms: ["HS256"],
    });
    if (
      !payload.sub ||
      typeof payload.email !== "string" ||
      typeof payload.sid !== "string"
    ) {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      role: typeof payload.role === "string" ? payload.role : "admin",
      sessionId: payload.sid,
    };
  } catch {
    return null;
  }
}
