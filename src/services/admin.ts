import { desc, eq } from "drizzle-orm";

import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { admins } from "@/server/db/schema";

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

/** Hash + store a new password for an admin. */
export async function updateAdminPassword(id: string, password: string) {
  await db
    .update(admins)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(admins.id, id));
}

/** True if at least one admin row exists (used to gate bootstrap). */
export async function anyAdminExists() {
  const rows = await db.select({ id: admins.id }).from(admins).limit(1);
  return rows.length > 0;
}

/** All admins, newest first — for the manage-admins table. */
export function listAdmins() {
  return db
    .select({
      id: admins.id,
      name: admins.name,
      email: admins.email,
      role: admins.role,
      createdAt: admins.createdAt,
    })
    .from(admins)
    .orderBy(desc(admins.createdAt));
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
