import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { anonymousActor, audit, userActor } from "@/server/audit";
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

  const { email } = parsed.data;
  const failed = (reason: string, user?: { id: string; email: string }) =>
    audit({
      action: "user.login_failed",
      actor: anonymousActor(email),
      target: user
        ? { type: "user", id: user.id, label: user.email }
        : undefined,
      metadata: { reason, client: "api" },
    });

  if (!(await allowAuthAttempt("signin", email))) {
    await failed("rate_limited");
    throw HttpError.tooManyRequests(RATE_LIMIT_MESSAGE);
  }

  const user = await getUserByEmail(email);
  if (!user?.passwordHash) {
    // Equalize timing with the real-verify path (no email enumeration).
    fakePasswordCheck(parsed.data.password);
    await failed(user ? "no_password" : "unknown_email", user);
    throw HttpError.unauthorized("Invalid email or password");
  }
  if (!verifyPassword(parsed.data.password, user.passwordHash)) {
    await failed("bad_password", user);
    throw HttpError.unauthorized("Invalid email or password");
  }

  await audit({
    action: "user.login",
    actor: userActor(user),
    metadata: { method: "credentials", client: "api" },
  });
  return apiSuccess(await issueApiTokens(user), "Signed in");
});
