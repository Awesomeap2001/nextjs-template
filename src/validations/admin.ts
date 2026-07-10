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

/** Change-password form for the signed-in admin (their own account). */
export const changeAdminPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must differ from the current one",
    path: ["newPassword"],
  });

/**
 * Query params for the admin users listing (`GET /api/admin/users`). Coerces
 * the raw `searchParams` strings into numbers and applies safe defaults, so the
 * route handler can hand the result straight to `listUsers()`.
 */
export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(["name", "email", "emailVerified"]).nullish(),
  direction: z.enum(["asc", "desc"]).nullish(),
  search: z.string().trim().max(255).optional(),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type NewAdminInput = z.infer<typeof newAdminSchema>;
export type ChangeAdminPasswordInput = z.infer<
  typeof changeAdminPasswordSchema
>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
