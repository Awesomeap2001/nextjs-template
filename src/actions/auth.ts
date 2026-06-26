"use server";

import { AuthError } from "next-auth";

import { ROUTES } from "@/constants";
import { sendWelcomeEmail } from "@/services/email";
import { signIn, signOut } from "@/server/auth";
import { createUser, getUserByEmail } from "@/services/user";
import { signUpSchema } from "@/validations/auth";

export interface AuthActionState {
  error?: string;
}

/** Create a user with email + password, then sign them in. */
export async function registerUser(
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { name, email, password } = parsed.data;

  const existing = await getUserByEmail(email);
  if (existing) {
    return { error: "An account with that email already exists" };
  }

  await createUser({ name, email, password });

  // Best-effort welcome email — never fail sign-up if email sending fails.
  try {
    await sendWelcomeEmail(email, name);
  } catch (err) {
    console.error("[email] welcome email failed", err);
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
  _prev: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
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
