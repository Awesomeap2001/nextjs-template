import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { deleteUserSession } from "@/services/user-session";
import { refreshTokenSchema } from "@/validations/auth";

/**
 * Revoke a refresh token (deletes its `sessions` row). Idempotent — an
 * unknown token still returns success. The paired access token stays valid
 * for its remaining TTL (≤15 min); clients should discard both.
 */
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body: unknown = await req.json().catch(() => null);
  const parsed = refreshTokenSchema.safeParse(body);
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid input", parsed.error.flatten());
  }

  await deleteUserSession(parsed.data.refreshToken);
  return apiSuccess(null, "Signed out");
});
