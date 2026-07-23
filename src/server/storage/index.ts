import { env } from "@/lib/env";
import { localDriver } from "./local";
import { s3Driver } from "./s3";
import { type StorageDriver } from "./types";

/**
 * The configured storage driver. Server-only — everything media-related goes
 * through this (or `services/media.ts`), never through fs/S3 directly.
 */
export const storage: StorageDriver =
  env.STORAGE_DRIVER === "s3" ? s3Driver : localDriver;

/**
 * Absolute URL for a stored media key — THE way media reaches the client.
 * DB rows hold storage keys, so switching drivers never breaks existing
 * references; always map through this before sending an image to the
 * frontend. Values that are already absolute (OAuth avatar URLs) pass
 * through untouched.
 */
export function getMediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (/^https?:\/\//i.test(key)) return key;
  return storage.getUrl(key);
}

export { resolveLocalPath } from "./local";
