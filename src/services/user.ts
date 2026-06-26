import { eq } from "drizzle-orm";

import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

/**
 * User data-access layer. Pure DB/business logic — no FormData, no redirects,
 * no cookies. Called from server actions, route handlers, and server
 * components. Server-only (imports the DB + Node crypto via `password`).
 */

export function getUserByEmail(email: string) {
  return db.query.users.findFirst({ where: eq(users.email, email) });
}

export function getUserById(id: string) {
  return db.query.users.findFirst({ where: eq(users.id, id) });
}

export async function updateUserName(id: string, name: string) {
  await db.update(users).set({ name }).where(eq(users.id, id));
}

export async function updateUserPassword(id: string, password: string) {
  await db
    .update(users)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(users.id, id));
}

export async function deleteUser(id: string) {
  await db.delete(users).where(eq(users.id, id));
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const [user] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: hashPassword(input.password),
    })
    .returning({ id: users.id, email: users.email });

  return user;
}
