import { asc, count, desc, eq, ilike, or } from "drizzle-orm";

import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";

/**
 * User data-access layer. Pure DB/business logic — no FormData, no redirects,
 * no cookies. Called from server actions, route handlers, and server
 * components. Server-only (imports the DB + Node crypto via `password`).
 */

/** Columns the admin users table is allowed to sort by. */
const SORTABLE_USER_COLUMNS = {
  name: users.name,
  email: users.email,
  emailVerified: users.emailVerified,
} as const;

export type UserSortColumn = keyof typeof SORTABLE_USER_COLUMNS;

export interface ListUsersParams {
  page: number;
  pageSize: number;
  sort?: UserSortColumn | null;
  direction?: "asc" | "desc" | null;
  search?: string;
}

/**
 * Paginated user listing for the admin panel. Returns the page of rows plus the
 * total matching count (so the client can render pagination). Optional
 * case-insensitive search over name + email, optional sort on a whitelisted
 * column. Default order is newest-first (`users.id` is UUIDv7, time-ordered).
 */
export async function listUsers(params: ListUsersParams) {
  const { page, pageSize, sort, direction, search } = params;

  const where = search
    ? or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`))
    : undefined;

  const sortColumn = sort ? SORTABLE_USER_COLUMNS[sort] : null;
  const orderBy =
    sortColumn && direction
      ? direction === "asc"
        ? asc(sortColumn)
        : desc(sortColumn)
      : desc(users.id);

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
      })
      .from(users)
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(users).where(where),
  ]);

  return { rows, totalCount: totals[0]?.value ?? 0 };
}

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
