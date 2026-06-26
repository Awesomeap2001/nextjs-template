import { eq } from "drizzle-orm";

import { generateToken, hashToken } from "@/server/auth/tokens";
import { db } from "@/server/db";
import { passwordResetTokens } from "@/server/db/schema";

/** How long a reset token stays valid. */
const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Issue a password-reset token for a user. Any existing tokens for that user
 * are invalidated first (one active link at a time). Returns the **raw** token
 * to embed in the email link — only its hash is stored.
 */
export async function createPasswordResetToken(
  userId: string,
): Promise<string> {
  await db
    .delete(passwordResetTokens)
    .where(eq(passwordResetTokens.userId, userId));

  const token = generateToken();
  await db.insert(passwordResetTokens).values({
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
  });

  return token;
}

/**
 * Validate + consume a reset token. The matched row is always deleted
 * (single-use), even when expired. Returns the user id when the token is valid
 * and unexpired, otherwise `null`.
 */
export async function consumePasswordResetToken(
  token: string,
): Promise<string | null> {
  const row = await db.query.passwordResetTokens.findFirst({
    where: eq(passwordResetTokens.tokenHash, hashToken(token)),
  });
  if (!row) return null;

  await db
    .delete(passwordResetTokens)
    .where(eq(passwordResetTokens.id, row.id));

  if (row.expiresAt.getTime() < Date.now()) return null;
  return row.userId;
}
