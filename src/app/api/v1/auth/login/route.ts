import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { issueApiTokens } from "@/server/auth/api-token";
import { fakePasswordCheck, verifyPassword } from "@/server/auth/password";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { getUserByEmail } from "@/services/user";
import { signInSchema } from "@/validations/auth";

/** Token login for non-browser clients. Returns an access/refresh pair. */
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body: unknown = await req.json().catch(() => null);
  const parsed = signInSchema.safeParse(body);
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid input", parsed.error.flatten());
  }

  if (!(await allowAuthAttempt("signin", parsed.data.email))) {
    throw HttpError.tooManyRequests(RATE_LIMIT_MESSAGE);
  }

  const user = await getUserByEmail(parsed.data.email);
  if (!user?.passwordHash) {
    // Equalize timing with the real-verify path (no email enumeration).
    fakePasswordCheck(parsed.data.password);
    throw HttpError.unauthorized("Invalid email or password");
  }
  if (!verifyPassword(parsed.data.password, user.passwordHash)) {
    throw HttpError.unauthorized("Invalid email or password");
  }

  return apiSuccess(await issueApiTokens(user), "Signed in");
});
