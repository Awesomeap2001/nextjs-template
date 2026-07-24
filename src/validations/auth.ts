import { z } from "zod";

import { dobSchema } from "@/validations/profile";

/** Schema for the public sign-up form (email + password credentials). */
export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(255),
    email: z.string().email("Enter a valid email"),
    dob: dobSchema.optional(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Schema used inside the NextAuth Credentials `authorize` callback. Looser than
 * `signUpSchema` — we only need a well-formed email and a non-empty password to
 * attempt a lookup; the real check is the password hash comparison. The `max`
 * still matters: scrypt on an unbounded input is a CPU-DoS vector.
 */
export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
});

/** Sign-in form. */
export const signInSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required").max(128),
});

/** Forgot-password form — request a reset link by email. */
export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

/** Reset-password form fields (the token comes from the URL, not a field). */
export const resetPasswordFormSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** Full reset-password action input: form fields + the emailed token. */
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Missing reset token"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/** Token-API refresh/logout body. */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Missing refresh token"),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type CredentialsInput = z.infer<typeof credentialsSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormInput = z.infer<typeof resetPasswordFormSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
