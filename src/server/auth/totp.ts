import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

import { APP_NAME } from "@/constants";

/**
 * Minimal RFC 6238 TOTP (SHA-1, 6 digits, 30s period) — the profile every
 * authenticator app defaults to. Node `crypto` only, no dependencies.
 * Server-side use; secrets are stored AES-encrypted (`server/crypto.ts`).
 */

const PERIOD_S = 30;
const DIGITS = 6;
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(str: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of str.toUpperCase().replace(/=+$/, "")) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

/** New random secret (base32) to enroll in an authenticator app. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

function hotp(secret: string, counter: number): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", base32Decode(secret)).update(msg).digest();
  const offset = digest[digest.length - 1]! & 0xf;
  const code =
    ((digest[offset]! & 0x7f) << 24) |
    (digest[offset + 1]! << 16) |
    (digest[offset + 2]! << 8) |
    digest[offset + 3]!;
  return (code % 10 ** DIGITS).toString().padStart(DIGITS, "0");
}

/** Verify a 6-digit code, allowing ±1 time step of clock drift. */
export function verifyTotpCode(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const counter = Math.floor(Date.now() / 1000 / PERIOD_S);
  const given = Buffer.from(code);
  for (const step of [0, -1, 1]) {
    const expected = Buffer.from(hotp(secret, counter + step));
    if (timingSafeEqual(given, expected)) return true;
  }
  return false;
}

/** otpauth:// URI for authenticator apps (QR payload / manual entry). */
export function totpKeyUri(secret: string, accountEmail: string): string {
  const issuer = encodeURIComponent(APP_NAME);
  const account = encodeURIComponent(accountEmail);
  return `otpauth://totp/${issuer}:${account}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=${DIGITS}&period=${PERIOD_S}`;
}
