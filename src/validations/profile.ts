import { z } from "zod";

/**
 * Date of birth as a "yyyy-MM-dd" string, never a Date — a calendar date has
 * no timezone, and serializing a midnight Date across the wire can shift the
 * day. Shared by the signup and admin user schemas.
 */
export const dobSchema = z
  .string()
  .date("Enter a valid date")
  .refine(
    (v) => new Date(v).getTime() <= Date.now(),
    "Date of birth can't be in the future",
  );

/** Editable profile fields. */
export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  dob: dobSchema.optional(),
});

/** Change-password form (for credentials users). */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required").max(128),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
