import { z } from "zod";

/** Admin sign-in form. */
export const adminLoginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

/** Create-admin form (bootstrap + create-another). */
export const newAdminSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type NewAdminInput = z.infer<typeof newAdminSchema>;
