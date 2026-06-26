import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

/**
 * Password hashing using Node's built-in scrypt — no external dependency.
 * Stored format: `<salt-hex>:<hash-hex>`.
 *
 * NOTE: uses Node `crypto`, so only import this from server-side code
 * (server actions / server components / route handlers), never from the edge
 * middleware or client components.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;

  const hashBuffer = Buffer.from(hash, "hex");
  const testBuffer = scryptSync(password, salt, 64);

  return (
    hashBuffer.length === testBuffer.length &&
    timingSafeEqual(hashBuffer, testBuffer)
  );
}
