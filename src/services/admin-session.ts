import { and, desc, eq, gte, lt, ne } from "drizzle-orm";

import { ADMIN_SESSION_MAX_AGE } from "@/constants";
import { db } from "@/server/db";
import { admins, adminSessions } from "@/server/db/schema";

/**
 * Server-side admin sessions — the DB row is the source of truth; the cookie
 * only carries a signed pointer (session id) to it.
 */

export async function createAdminSession(adminId: string) {
  // Housekeeping: expired rows (any admin's) have no value, drop them now.
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()));

  const [session] = await db
    .insert(adminSessions)
    .values({
      adminId,
      expiresAt: new Date(Date.now() + ADMIN_SESSION_MAX_AGE * 1000),
    })
    .returning({ id: adminSessions.id });

  return session;
}

/**
 * Resolve a session id to its admin. Returns null when the row is missing or
 * expired (expired rows are deleted on sight — lazy cleanup).
 */
export async function getValidAdminSession(sessionId: string) {
  const [row] = await db
    .select({
      sessionId: adminSessions.id,
      expiresAt: adminSessions.expiresAt,
      admin: {
        id: admins.id,
        email: admins.email,
        role: admins.role,
      },
    })
    .from(adminSessions)
    .innerJoin(admins, eq(adminSessions.adminId, admins.id))
    .where(eq(adminSessions.id, sessionId))
    .limit(1);

  if (!row) return null;
  if (row.expiresAt.getTime() < Date.now()) {
    await db.delete(adminSessions).where(eq(adminSessions.id, sessionId));
    return null;
  }
  return row.admin;
}

/**
 * Active (unexpired) sessions for the sessions page, newest first — all
 * admins' when `adminId` is omitted (superadmin view), otherwise one admin's.
 */
export async function listAdminSessions(adminId?: string) {
  const where = adminId
    ? and(
        eq(adminSessions.adminId, adminId),
        gte(adminSessions.expiresAt, new Date()),
      )
    : gte(adminSessions.expiresAt, new Date());

  return db
    .select({
      id: adminSessions.id,
      adminId: adminSessions.adminId,
      createdAt: adminSessions.createdAt,
      expiresAt: adminSessions.expiresAt,
      adminName: admins.name,
      adminEmail: admins.email,
    })
    .from(adminSessions)
    .innerJoin(admins, eq(adminSessions.adminId, admins.id))
    .where(where)
    .orderBy(desc(adminSessions.createdAt));
}

export function getAdminSessionById(sessionId: string) {
  return db.query.adminSessions.findFirst({
    where: eq(adminSessions.id, sessionId),
  });
}

export async function deleteAdminSession(sessionId: string) {
  await db.delete(adminSessions).where(eq(adminSessions.id, sessionId));
}

/** Revoke all of an admin's sessions, optionally sparing one (the caller's). */
export async function deleteAdminSessions(
  adminId: string,
  exceptSessionId?: string,
) {
  await db
    .delete(adminSessions)
    .where(
      exceptSessionId
        ? and(
            eq(adminSessions.adminId, adminId),
            ne(adminSessions.id, exceptSessionId),
          )
        : eq(adminSessions.adminId, adminId),
    );
}
