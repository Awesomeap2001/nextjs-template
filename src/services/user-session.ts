import { and, eq, lt, ne } from "drizzle-orm";

import { USER_SESSION_MAX_AGE } from "@/constants";
import { generateToken } from "@/server/auth/tokens";
import { db } from "@/server/db";
import { sessions, users } from "@/server/db/schema";

/**
 * Server-side user sessions — the DB row is the source of truth; the NextAuth
 * JWT only carries the session token (`sid` claim) pointing at it. Mirrors
 * `services/admin-session.ts` over the adapter's `sessions` table.
 */

export async function createUserSession(
  userId: string,
  maxAgeSeconds: number = USER_SESSION_MAX_AGE,
) {
  // Housekeeping: expired rows (any user's) have no value, drop them now.
  await db.delete(sessions).where(lt(sessions.expires, new Date()));

  const sessionToken = generateToken();
  await db.insert(sessions).values({
    sessionToken,
    userId,
    expires: new Date(Date.now() + maxAgeSeconds * 1000),
  });

  return sessionToken;
}

/**
 * Resolve a session token to its user id. Returns null when the row is
 * missing, expired (deleted on sight — lazy cleanup), or the user is
 * soft-deleted.
 */
export async function getValidUserSession(sessionToken: string) {
  const [row] = await db
    .select({
      userId: sessions.userId,
      expires: sessions.expires,
      deletedAt: users.deletedAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.sessionToken, sessionToken))
    .limit(1);

  if (!row) return null;
  if (row.expires.getTime() < Date.now() || row.deletedAt) {
    await db.delete(sessions).where(eq(sessions.sessionToken, sessionToken));
    return null;
  }
  return row.userId;
}

/**
 * Refresh-token rotation for the token API: consume the old row, issue a
 * fresh one (sliding 30-day window). A reused (already-rotated or revoked)
 * token finds no row and returns null — the caller must re-authenticate.
 */
export async function rotateUserSession(sessionToken: string) {
  const userId = await getValidUserSession(sessionToken);
  if (!userId) return null;

  await deleteUserSession(sessionToken);
  return { userId, sessionToken: await createUserSession(userId) };
}

export async function deleteUserSession(sessionToken: string) {
  await db.delete(sessions).where(eq(sessions.sessionToken, sessionToken));
}

/** Revoke all of a user's sessions, optionally sparing one (the caller's). */
export async function deleteUserSessions(
  userId: string,
  exceptSessionToken?: string,
) {
  await db
    .delete(sessions)
    .where(
      exceptSessionToken
        ? and(
            eq(sessions.userId, userId),
            ne(sessions.sessionToken, exceptSessionToken),
          )
        : eq(sessions.userId, userId),
    );
}
