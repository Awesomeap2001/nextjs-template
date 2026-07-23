import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

import { API_ACCESS_TOKEN_MAX_AGE } from "@/constants";
import { getMediaUrl } from "@/server/storage";
import { createUserSession } from "@/services/user-session";
import { getSigningSecret } from "./admin-token";

/**
 * Bearer tokens for non-browser clients (`/api/v1/**`). Same pattern as the
 * web session, different transport: the refresh token IS a `sessions`-row
 * token (revocable server state), the access token is a short-lived signed
 * JWT verified without touching the DB. Revocation lag = access-token TTL.
 */

export interface ApiAccessPayload {
  userId: string;
  /** The `sessions`-row token this access token was minted from. */
  sessionId: string;
}

export async function signApiAccessToken(
  payload: ApiAccessPayload,
): Promise<string> {
  return new SignJWT({ purpose: "api-access", sid: payload.sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${API_ACCESS_TOKEN_MAX_AGE}s`)
    .sign(getSigningSecret());
}

/** Signature + purpose check only — no DB. Returns null on any failure. */
export async function verifyApiAccessToken(
  token: string,
): Promise<ApiAccessPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSigningSecret(), {
      algorithms: ["HS256"],
    });
    // The purpose claim keeps admin/2FA tokens (same secret) from passing.
    if (
      payload.purpose !== "api-access" ||
      !payload.sub ||
      typeof payload.sid !== "string"
    ) {
      return null;
    }
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
}

export interface ApiTokenBundle {
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    emailVerified: Date | null;
  };
  accessToken: string;
  /** Seconds until `accessToken` expires — refresh before this. */
  accessTokenExpiresIn: number;
  refreshToken: string;
}

/** Create a session row (= refresh token) and mint the matching access token. */
export async function issueApiTokens(
  user: ApiTokenBundle["user"],
): Promise<ApiTokenBundle> {
  const refreshToken = await createUserSession(user.id);
  const accessToken = await signApiAccessToken({
    userId: user.id,
    sessionId: refreshToken,
  });
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      image: getMediaUrl(user.image),
      emailVerified: user.emailVerified,
    },
    accessToken,
    accessTokenExpiresIn: API_ACCESS_TOKEN_MAX_AGE,
    refreshToken,
  };
}
