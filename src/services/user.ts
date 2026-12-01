import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
} from "drizzle-orm";

import { hashPassword } from "@/server/auth/password";
import { db } from "@/server/db";
import { users } from "@/server/db/schema";
import { getMediaUrl } from "@/server/storage";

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
  dob: users.dob,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
} as const;

export type UserSortColumn = keyof typeof SORTABLE_USER_COLUMNS;

export interface ListUsersParams {
  page: number;
  pageSize: number;
  sort?: UserSortColumn | null;
  direction?: "asc" | "desc" | null;
  search?: string;
  status?: "verified" | "unverified" | null;
}

/**
 * Paginated user listing for the admin panel. Returns the page of rows plus the
 * total matching count (so the client can render pagination). Optional
 * case-insensitive search over name + email, optional sort on a whitelisted
 * column. Default order is newest-first (`users.id` is UUIDv7, time-ordered).
 */
type UserFilters = Omit<ListUsersParams, "page" | "pageSize">;

function userFilters({ sort, direction, search, status }: UserFilters) {
  // Soft-deleted users never show up in the listing.
  const conditions = [isNull(users.deletedAt)];
  if (search) {
    conditions.push(
      or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`))!,
    );
  }
  if (status === "verified") conditions.push(isNotNull(users.emailVerified));
  if (status === "unverified") conditions.push(isNull(users.emailVerified));
  const where = and(...conditions);

  const sortColumn = sort ? SORTABLE_USER_COLUMNS[sort] : null;
  const orderBy =
    sortColumn && direction
      ? direction === "asc"
        ? asc(sortColumn)
        : desc(sortColumn)
      : desc(users.id);

  return { where, orderBy };
}

export async function listUsers(params: ListUsersParams) {
  const { page, pageSize } = params;
  const { where, orderBy } = userFilters(params);

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
        dob: users.dob,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(users).where(where),
  ]);

  return {
    // Clients get full media URLs, never raw storage keys.
    rows: rows.map((row) => ({ ...row, image: getMediaUrl(row.image) })),
    totalCount: totals[0]?.value ?? 0,
  };
}

export function getUserByEmail(email: string) {
  return db.query.users.findFirst({
    where: and(eq(users.email, email), isNull(users.deletedAt)),
  });
}

export function getUserById(id: string) {
  return db.query.users.findFirst({
    where: and(eq(users.id, id), isNull(users.deletedAt)),
  });
}

/**
 * Email availability check that INCLUDES soft-deleted rows — the unique
 * constraint on `users.email` still covers them, so an insert/update against a
 * soft-deleted user's email would blow up otherwise.
 */
export async function isUserEmailTaken(email: string, excludeUserId?: string) {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(
      excludeUserId
        ? and(eq(users.email, email), ne(users.id, excludeUserId))
        : eq(users.email, email),
    )
    .limit(1);
  return rows.length > 0;
}

export async function updateUserProfile(
  id: string,
  input: { name: string; dob: string | null },
) {
  await db
    .update(users)
    .set({ name: input.name, dob: input.dob })
    .where(eq(users.id, id));
}

/** Set (or clear) the user's avatar. `image` is a storage key, not a URL. */
export async function updateUserImage(id: string, image: string | null) {
  await db.update(users).set({ image }).where(eq(users.id, id));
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

/** Soft delete — hides the user from listings and blocks sign-in. */
export async function softDeleteUser(id: string) {
  await db
    .update(users)
    .set({ deletedAt: new Date() })
    .where(and(eq(users.id, id), isNull(users.deletedAt)));
}

/** Same filters/order as the listing, unpaginated. Fetches `limit + 1` so callers can tell it was capped. */
export function exportUsers(filters: UserFilters, limit: number) {
  const { where, orderBy } = userFilters(filters);
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      dob: users.dob,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(where)
    .orderBy(orderBy)
    .limit(limit + 1);
}

/** Bulk soft delete; returns only the rows that were actually deleted. */
export function softDeleteUsers(ids: string[]) {
  return db
    .update(users)
    .set({ deletedAt: new Date() })
    .where(and(inArray(users.id, ids), isNull(users.deletedAt)))
    .returning({ id: users.id, email: users.email });
}

/** Bulk verify/unverify; skips rows already in the target state. */
export function setUsersEmailVerified(ids: string[], verified: boolean) {
  return db
    .update(users)
    .set({ emailVerified: verified ? new Date() : null })
    .where(
      and(
        inArray(users.id, ids),
        isNull(users.deletedAt),
        verified ? isNull(users.emailVerified) : isNotNull(users.emailVerified),
      ),
    )
    .returning({ id: users.id, email: users.email });
}

/** Admin edit: name + email + dob, and optionally a new password. */
export async function adminUpdateUser(
  id: string,
  input: { name: string; email: string; dob: string | null; password?: string },
) {
  await db
    .update(users)
    .set({
      name: input.name,
      email: input.email,
      dob: input.dob,
      ...(input.password ? { passwordHash: hashPassword(input.password) } : {}),
    })
    .where(eq(users.id, id));
}

/** Toggle the email-verified flag (verified = timestamp, unverified = null). */
export async function setUserEmailVerified(id: string, verified: boolean) {
  await db
    .update(users)
    .set({ emailVerified: verified ? new Date() : null })
    .where(eq(users.id, id));
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  dob?: string;
  emailVerified?: boolean;
}) {
  const [user] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      dob: input.dob,
      passwordHash: hashPassword(input.password),
      emailVerified: input.emailVerified ? new Date() : undefined,
    })
    .returning({ id: users.id, email: users.email });

  return user;
}
