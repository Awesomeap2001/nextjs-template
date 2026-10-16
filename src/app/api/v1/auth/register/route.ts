import { type NextRequest } from "next/server";

import { APP_URL, ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { userActor, audit } from "@/server/audit";
import { notify } from "@/server/notifications";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { issueApiTokens } from "@/server/auth/api-token";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { sendWelcomeEmail } from "@/services/email";
import { createEmailVerificationToken } from "@/services/email-verification";
import { createUser, getUserByEmail, getUserById } from "@/services/user";
import { signUpSchema } from "@/validations/auth";

/** Token sign-up for non-browser clients: create the account, return tokens. */
export const POST = withErrorHandler(async (req: NextRequest) => {
  const body: unknown = await req.json().catch(() => null);
  const parsed = signUpSchema.safeParse(body);
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid input", parsed.error.flatten());
  }
  const { name, email, password, dob } = parsed.data;

  if (!(await allowAuthAttempt("signup", email))) {
    throw HttpError.tooManyRequests(RATE_LIMIT_MESSAGE);
  }

  if (await getUserByEmail(email)) {
    throw HttpError.conflict("An account with that email already exists");
  }

  const created = await createUser({ name, email, password, dob });
  if (!created) throw HttpError.internal();
  await audit({
    action: "user.signup",
    actor: userActor(created),
    metadata: { method: "credentials", client: "api" },
  });
  await notify(created.id, "account.welcome");

  // Best-effort welcome email (with verification link) — never fail sign-up
  // if email sending fails.
  try {
    const token = await createEmailVerificationToken(created.id);
    await sendWelcomeEmail(email, {
      name,
      verifyUrl: `${APP_URL}${ROUTES.verifyEmail}?token=${token}`,
    });
  } catch (err) {
    logger.warn("Welcome email failed", err);
  }

  const user = await getUserById(created.id);
  if (!user) throw HttpError.internal();
  return apiSuccess(await issueApiTokens(user), "Account created", 201);
});
