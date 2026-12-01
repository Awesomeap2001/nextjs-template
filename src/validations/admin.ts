import { z } from "zod";

import { ADMIN_ROLE_KEYS } from "@/constants/rbac";
import { dobSchema } from "@/validations/profile";

/** Admin sign-in form. */
export const adminLoginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required").max(128),
});

/** Create-admin form (bootstrap + create-another). */
export const newAdminSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

/** Edit-profile form for the signed-in admin. Email is intentionally absent —
 * it's the admin's login identity and can't be changed here. */
export const adminProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
});

/** Change-password form for the signed-in admin (their own account). */
export const changeAdminPasswordSchema = z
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
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "New password must differ from the current one",
    path: ["newPassword"],
  });

/** 6-digit TOTP code (2FA login step + setup confirmation). */
export const adminTotpCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
});

/** Disabling 2FA re-asks for the password so a hijacked session can't. */
export const disableAdminTotpSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
});

/**
 * Query params for the admin users listing (`GET /api/admin/users`). Coerces
 * the raw `searchParams` strings into numbers and applies safe defaults, so the
 * route handler can hand the result straight to `listUsers()`.
 */
export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z
    .enum(["name", "email", "emailVerified", "dob", "createdAt", "updatedAt"])
    .nullish(),
  direction: z.enum(["asc", "desc"]).nullish(),
  search: z.string().trim().max(255).optional(),
  status: z.enum(["verified", "unverified"]).nullish(),
});

/** Admin "Add user" dialog. */
export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  dob: dobSchema.optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

/** Admin "Edit user" dialog — blank password means "keep the current one". */
export const adminUpdateUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  dob: dobSchema.optional(),
  password: z
    .literal("")
    .or(
      z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password is too long"),
    ),
});

/** Client-side form variant (`id` comes from the row, not a field). */
export const adminEditUserFormSchema = adminUpdateUserSchema.omit({ id: true });

export const adminRoleSchema = z.enum(ADMIN_ROLE_KEYS);

/** Bulk actions from the users table — one page at most. */
export const adminBulkUsersSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
  action: z.enum(["delete", "verify", "unverify"]),
});

/** Query for `GET /api/admin/sessions` — omitted adminId = the caller's own. */
export const adminSessionsQuerySchema = z.object({
  adminId: z.string().uuid().optional(),
});

/** Query params for the admins listing (`GET /api/admin/admins`). */
export const listAdminsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(["name", "email", "role", "createdAt", "updatedAt"]).nullish(),
  direction: z.enum(["asc", "desc"]).nullish(),
  search: z.string().trim().max(255).optional(),
  role: adminRoleSchema.nullish(),
});

/** "Add admin" dialog — create-admin with an explicit role. */
export const adminCreateAdminSchema = newAdminSchema.extend({
  role: adminRoleSchema,
});

/** "Edit admin" dialog action input — blank password keeps the current one. */
export const adminUpdateAdminSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  role: adminRoleSchema,
  password: z
    .literal("")
    .or(
      z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password is too long"),
    ),
});

/** Client-side form variant (`id` comes from the row, not a field). */
export const adminEditAdminFormSchema = adminUpdateAdminSchema.omit({
  id: true,
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminTotpCodeInput = z.infer<typeof adminTotpCodeSchema>;
export type DisableAdminTotpInput = z.infer<typeof disableAdminTotpSchema>;
export type NewAdminInput = z.infer<typeof newAdminSchema>;
export type AdminProfileInput = z.infer<typeof adminProfileSchema>;
export type ChangeAdminPasswordInput = z.infer<
  typeof changeAdminPasswordSchema
>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export type ListAdminsQuery = z.infer<typeof listAdminsQuerySchema>;
export type AdminBulkUsersInput = z.infer<typeof adminBulkUsersSchema>;
export type AdminCreateAdminInput = z.infer<typeof adminCreateAdminSchema>;
export type AdminUpdateAdminInput = z.infer<typeof adminUpdateAdminSchema>;
