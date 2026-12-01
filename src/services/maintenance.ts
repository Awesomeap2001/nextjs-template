import { and, isNull, lt } from "drizzle-orm";

import { db } from "@/server/db";
import {
  adminPasswordResetTokens,
  adminSessions,
  emailVerificationTokens,
  notifications,
  passwordResetTokens,
  sessions,
  verificationTokens,
} from "@/server/db/schema";

/** Expired sessions and single-use tokens. Valid rows are never touched. */
export async function deleteExpiredSessionsAndTokens(now = new Date()) {
  const [
    userSessions,
    adminSessionRows,
    resetTokens,
    adminResetTokens,
    verifyTokens,
    authTokens,
  ] = await Promise.all([
    db.delete(sessions).where(lt(sessions.expires, now)),
    db.delete(adminSessions).where(lt(adminSessions.expiresAt, now)),
    db
      .delete(passwordResetTokens)
      .where(lt(passwordResetTokens.expiresAt, now)),
    db
      .delete(adminPasswordResetTokens)
      .where(lt(adminPasswordResetTokens.expiresAt, now)),
    db
      .delete(emailVerificationTokens)
      .where(lt(emailVerificationTokens.expiresAt, now)),
    db.delete(verificationTokens).where(lt(verificationTokens.expires, now)),
  ]);

  return {
    userSessions: userSessions.count,
    adminSessions: adminSessionRows.count,
    passwordResetTokens: resetTokens.count,
    adminPasswordResetTokens: adminResetTokens.count,
    emailVerificationTokens: verifyTokens.count,
    verificationTokens: authTokens.count,
  };
}

/**
 * Personal notifications only. Broadcast rows are the admin's send history
 * and are deleted from the admin UI.
 */
export async function deleteOldNotifications(olderThan: Date) {
  const result = await db
    .delete(notifications)
    .where(
      and(
        lt(notifications.createdAt, olderThan),
        isNull(notifications.broadcastId),
      ),
    );
  return result.count;
}
