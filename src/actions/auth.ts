"use server";

import { AuthError } from "next-auth";

import { ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { sendWelcomeEmail } from "@/services/email";
import { signIn, signOut } from "@/server/auth";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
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

  const { name, email, password } = parsed.data;

  if (!(await allowAuthAttempt("signup", email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  const existing = await getUserByEmail(email);
  if (existing) {
    return { error: "An account with that email already exists" };
  }

  await createUser({ name, email, password });

  // Best-effort welcome email — never fail sign-up if email sending fails.
  try {
    await sendWelcomeEmail(email, name);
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
