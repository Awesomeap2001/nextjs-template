import { createHash, randomBytes } from "crypto";

/**
 * Opaque token helpers for email links (password reset, etc.).
 *
 * Tokens are high-entropy random strings, so a fast SHA-256 hash is enough for
 * storage — no need for a slow password hash. The raw token goes in the email
 * link; only its hash is stored, so a DB leak can't be replayed.
 *
 * Node `crypto` only — server-side use.
 */
export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
