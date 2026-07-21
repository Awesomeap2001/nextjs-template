import { type NextRequest } from "next/server";

import { API_ACCESS_TOKEN_MAX_AGE } from "@/constants";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { signApiAccessToken } from "@/server/auth/api-token";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { getUserById } from "@/services/user";
import { rotateUserSession } from "@/services/user-session";
import { refreshTokenSchema } from "@/validations/auth";

/**
 * Exchange a refresh token for a fresh access/refresh pair. The old refresh
 * token is consumed (rotation) — reusing it, or any revoked token, gets a 401
 * and the client must sign in again.
 */
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body: unknown = await req.json().catch(() => null);
  const parsed = refreshTokenSchema.safeParse(body);
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid input", parsed.error.flatten());
  }

  // Keyed by token, not user: slows down brute-forcing token values.
  if (
    !(await allowAuthAttempt(
      "api-refresh",
      parsed.data.refreshToken.slice(0, 16),
    ))
  ) {
    throw HttpError.tooManyRequests(RATE_LIMIT_MESSAGE);
  }

  const rotated = await rotateUserSession(parsed.data.refreshToken);
  if (!rotated) {
    throw HttpError.unauthorized("Invalid or expired refresh token");
  }

  const user = await getUserById(rotated.userId);
  if (!user) throw HttpError.unauthorized("Invalid or expired refresh token");

  const accessToken = await signApiAccessToken({
    userId: user.id,
    sessionId: rotated.sessionToken,
  });
  return apiSuccess(
    {
      accessToken,
      accessTokenExpiresIn: API_ACCESS_TOKEN_MAX_AGE,
      refreshToken: rotated.sessionToken,
    },
    "Token refreshed",
  );
});
