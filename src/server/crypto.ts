import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

import { env } from "@/lib/env";

/**
 * AES-256-GCM encryption for secret app settings. Key material comes from
 * SETTINGS_ENCRYPTION_KEY (preferred — rotating AUTH_SECRET then won't brick
 * stored secrets) with AUTH_SECRET as fallback so dev works with no extra env.
 */

const VERSION = "v1";

function getKey(): Buffer {
  const material = env.SETTINGS_ENCRYPTION_KEY ?? env.AUTH_SECRET;
  if (!material) {
    throw new Error(
      "Set SETTINGS_ENCRYPTION_KEY (or AUTH_SECRET) to store encrypted settings",
    );
  }
  return createHash("sha256").update(material).digest();
}

export function encryptSecret(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const parts = [iv, cipher.getAuthTag(), ciphertext].map((b) =>
    b.toString("base64url"),
  );
  return [VERSION, ...parts].join(".");
}

/** Returns null on tamper/format/wrong-key instead of throwing. */
export function decryptSecret(payload: string): string | null {
  const [version, iv, tag, ciphertext] = payload.split(".");
  if (version !== VERSION || !iv || !tag || !ciphertext) return null;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      getKey(),
      Buffer.from(iv, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertext, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    return null;
  }
}
