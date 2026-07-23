import { and, asc, count, desc, eq, ilike, ne, or } from "drizzle-orm";

import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { admins } from "@/server/db/schema";
import { getMediaUrl } from "@/server/storage";

/**
 * Admin data-access layer. Pure DB/business logic for the separate `admins`
 * table. Called from admin server actions and admin server components.
 */

export function getAdminByEmail(email: string) {
  return db.query.admins.findFirst({ where: eq(admins.email, email) });
}

export function getAdminById(id: string) {
  return db.query.admins.findFirst({ where: eq(admins.id, id) });
}

/** Self-service profile edit — name only; email is the login identity. */
export async function updateAdminName(id: string, name: string) {
  await db.update(admins).set({ name }).where(eq(admins.id, id));
}

/** Set (or clear) the admin's avatar. `image` is a storage key, not a URL. */
export async function updateAdminImage(id: string, image: string | null) {
  await db.update(admins).set({ image }).where(eq(admins.id, id));
}

/** Hash + store a new password (session revocation is the caller's job). */
export async function updateAdminPassword(id: string, password: string) {
  await db
    .update(admins)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(admins.id, id));
}

/** Store a (pre-encrypted) TOTP secret; enabling waits for code confirmation. */
export async function setAdminTotpSecret(id: string, encryptedSecret: string) {
  await db
    .update(admins)
    .set({ totpSecret: encryptedSecret, totpEnabledAt: null })
    .where(eq(admins.id, id));
}

/** Flip 2FA on once the admin has proven their app generates valid codes. */
export async function enableAdminTotp(id: string) {
  await db
    .update(admins)
    .set({ totpEnabledAt: new Date() })
    .where(eq(admins.id, id));
}

/** Remove 2FA entirely (self-disable or superadmin lockout recovery). */
export async function clearAdminTotp(id: string) {
  await db
    .update(admins)
    .set({ totpSecret: null, totpEnabledAt: null })
    .where(eq(admins.id, id));
}

/** True if at least one admin row exists (used to gate bootstrap). */
export async function anyAdminExists() {
  const rows = await db.select({ id: admins.id }).from(admins).limit(1);
  return rows.length > 0;
}

const SORTABLE_ADMIN_COLUMNS = {
  name: admins.name,
  email: admins.email,
  role: admins.role,
  createdAt: admins.createdAt,
  updatedAt: admins.updatedAt,
} as const;

export type AdminSortColumn = keyof typeof SORTABLE_ADMIN_COLUMNS;

export interface ListAdminsParams {
  page: number;
  pageSize: number;
  sort?: AdminSortColumn | null;
  direction?: "asc" | "desc" | null;
  search?: string;
  role?: string | null;
}

/** Paginated admins listing for the manage-admins table. */
export async function listAdmins(params: ListAdminsParams) {
  const { page, pageSize, sort, direction, search, role } = params;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(admins.name, `%${search}%`),
        ilike(admins.email, `%${search}%`),
      )!,
    );
  }
  if (role) conditions.push(eq(admins.role, role));
  const where = conditions.length ? and(...conditions) : undefined;

  const sortColumn = sort ? SORTABLE_ADMIN_COLUMNS[sort] : null;
  const orderBy =
    sortColumn && direction
      ? direction === "asc"
        ? asc(sortColumn)
        : desc(sortColumn)
      : desc(admins.id);

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: admins.id,
        name: admins.name,
        email: admins.email,
        image: admins.image,
        role: admins.role,
        createdAt: admins.createdAt,
        updatedAt: admins.updatedAt,
      })
      .from(admins)
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(admins).where(where),
  ]);

  return {
    // Clients get full media URLs, never raw storage keys.
    rows: rows.map((row) => ({ ...row, image: getMediaUrl(row.image) })),
    totalCount: totals[0]?.value ?? 0,
  };
}

export async function isAdminEmailTaken(email: string, excludeId?: string) {
  const rows = await db
    .select({ id: admins.id })
    .from(admins)
    .where(
      excludeId
        ? and(eq(admins.email, email), ne(admins.id, excludeId))
        : eq(admins.email, email),
    )
    .limit(1);
  return rows.length > 0;
}

/** Admin edit: name, email, role, and optionally a new password. */
export async function updateAdmin(
  id: string,
  input: { name: string; email: string; role: string; password?: string },
) {
  await db
    .update(admins)
    .set({
      name: input.name,
      email: input.email,
      role: input.role,
      ...(input.password ? { passwordHash: hashPassword(input.password) } : {}),
    })
    .where(eq(admins.id, id));
}

export async function createAdmin(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
}) {
  const [admin] = await db
    .insert(admins)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: hashPassword(input.password),
      // Omit `role` to fall back to the column default.
      ...(input.role ? { role: input.role } : {}),
    })
    .returning({ id: admins.id, email: admins.email, role: admins.role });

  return admin;
}

export function deleteAdminById(id: string) {
  return db.delete(admins).where(eq(admins.id, id));
}
