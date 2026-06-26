import { z } from "zod";

/** Schema for the public sign-up form (email + password credentials). */
export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(255),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Schema used inside the NextAuth Credentials `authorize` callback. Looser than
 * `signUpSchema` — we only need a well-formed email and a non-empty password to
 * attempt a lookup; the real check is the password hash comparison.
 */
export const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/** Forgot-password form — request a reset link by email. */
export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email"),
});

/** Reset-password form — set a new password using a token from the email. */
export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Missing reset token"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;
export type CredentialsInput = z.infer<typeof credentialsSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
