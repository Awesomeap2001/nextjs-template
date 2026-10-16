"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";

import { APP_URL, ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { sendWelcomeEmail } from "@/services/email";
import { signIn, signOut } from "@/server/auth";
import { anonymousActor, audit, userActor } from "@/server/audit";
import { isOAuthProviderEnabled } from "@/server/auth/oauth";
import { notify } from "@/server/notifications";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { createEmailVerificationToken } from "@/services/email-verification";
import { createUser, getUserByEmail } from "@/services/user";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
} from "@/validations/auth";

export interface AuthActionState {
  error?: string;
}

/** Create a user with email + password, then sign them in. */
export async function registerUser(
  input: SignUpInput,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { name, email, password, dob } = parsed.data;

  if (!(await allowAuthAttempt("signup", email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { error: "An account with that email already exists" };
  }

  const user = await createUser({ name, email, password, dob });
  if (user) {
    await audit({
      action: "user.signup",
      actor: userActor(user),
      metadata: { method: "credentials" },
    });
    await notify(user.id, "account.welcome");
  }

  // Best-effort welcome email (with verification link) — never fail sign-up
  // if email sending fails.
  try {
    const token = user
      ? await createEmailVerificationToken(user.id)
      : undefined;
    await sendWelcomeEmail(email, {
      name,
      verifyUrl: token
        ? `${APP_URL}${ROUTES.verifyEmail}?token=${token}`
        : undefined,
    });
  } catch (err) {
    logger.warn("Welcome email failed", err);
  }

  try {
    await signIn("credentials", { email, password, redirectTo: ROUTES.home });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created, but sign-in failed. Try signing in." };
    }
    throw error; // re-throw Next.js redirect
  }

  return {};
}

/** Sign in an existing user with email + password. */
export async function authenticate(
  input: SignInInput,
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Invalid email or password" };
  }

  if (!(await allowAuthAttempt("signin", parsed.data.email))) {
    await audit({
      action: "user.login_failed",
      actor: anonymousActor(parsed.data.email),
      metadata: { reason: "rate_limited" },
    });
    return { error: RATE_LIMIT_MESSAGE };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: ROUTES.home,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password" };
    }
    throw error; // re-throw Next.js redirect
  }
  return {};
}

export async function signOutUser() {
  await signOut({ redirectTo: ROUTES.home });
}

/** Kick off an OAuth sign-in (Google/GitHub/…) — provider must be enabled. */
export async function signInWithProvider(providerId: string) {
  if (!isOAuthProviderEnabled(providerId)) redirect(ROUTES.signIn);
  await signIn(providerId, { redirectTo: ROUTES.home });
}
