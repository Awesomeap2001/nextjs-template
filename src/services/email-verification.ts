import { eq, lt } from "drizzle-orm";

import { generateToken, hashToken } from "@/server/auth/tokens";
import { db } from "@/server/db";
import { emailVerificationTokens } from "@/server/db/schema";
import { setUserEmailVerified } from "@/services/user";

/** How long a verification link stays valid. */
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Issue an email-verification token for a user. Any existing tokens for that
 * user are invalidated first (one active link at a time). Returns the **raw**
 * token to embed in the email link — only its hash is stored.
 */
export async function createEmailVerificationToken(
  userId: string,
): Promise<string> {
  // Opportunistic cleanup: expired rows (any user's) have no value.
  await db
    .delete(emailVerificationTokens)
    .where(lt(emailVerificationTokens.expiresAt, new Date()));
  await db
    .delete(emailVerificationTokens)
    .where(eq(emailVerificationTokens.userId, userId));

  const token = generateToken();
  await db.insert(emailVerificationTokens).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
  });

  return token;
}

/**
 * Validate + consume a verification token. The matched row is always deleted
 * (single-use), even when expired. Returns the user id when the token is valid
 * and unexpired, otherwise `null`.
 */
export async function consumeEmailVerificationToken(
  token: string,
): Promise<string | null> {
  const row = await db.query.emailVerificationTokens.findFirst({
    where: eq(emailVerificationTokens.tokenHash, hashToken(token)),
  });
  if (!row) return null;

  await db
    .delete(emailVerificationTokens)
    .where(eq(emailVerificationTokens.id, row.id));

  if (row.expiresAt.getTime() < Date.now()) return null;
  return row.userId;
}

/** Consume a token and mark the owner's email verified. Returns the user id, or null. */
export async function verifyEmailWithToken(
  token: string,
): Promise<string | null> {
  const userId = await consumeEmailVerificationToken(token);
  if (!userId) return null;

  await setUserEmailVerified(userId, true);
  return userId;
}
