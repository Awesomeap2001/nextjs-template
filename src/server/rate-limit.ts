import { headers } from "next/headers";

/**
 * In-memory fixed-window rate limiter for credential endpoints (login,
 * sign-up, password reset). Zero dependencies, resets on server restart.
 *
 * Good enough for a single server instance. If you deploy serverless or
 * multi-instance, each instance keeps its own counters — swap the Map for a
 * shared store (Redis / Upstash Ratelimit) but keep the same call sites.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Purge expired buckets occasionally so the Map can't grow unbounded. */
function sweep(now: number) {
  if (buckets.size < 10_000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the window resets — only meaningful when `ok` is false. */
  retryAfterSeconds: number;
}

/** Count a hit against `key`; deny once `limit` hits land inside the window. */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  return { ok: true, retryAfterSeconds: 0 };
}

/** Best-effort client IP (first hop of x-forwarded-for, set by the platform/proxy). */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "unknown";
}

const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_IP_LIMIT = 30;
const AUTH_IDENTIFIER_LIMIT = 10;

/**
 * Guard for auth attempts: 30 per IP and 10 per identifier (email) per
 * 15-minute window. Both counters tick on every attempt; either can deny.
 * Returns true when the attempt is allowed.
 */
export async function allowAuthAttempt(
  scope: string,
  identifier: string,
): Promise<boolean> {
  const ip = await getClientIp();
  const perIp = rateLimit(`${scope}:ip:${ip}`, AUTH_IP_LIMIT, AUTH_WINDOW_MS);
  const perId = rateLimit(
    `${scope}:id:${identifier.toLowerCase()}`,
    AUTH_IDENTIFIER_LIMIT,
    AUTH_WINDOW_MS,
  );
  return perIp.ok && perId.ok;
}

/** Standard user-facing message when an auth attempt is rate limited. */
export const RATE_LIMIT_MESSAGE =
  "Too many attempts. Please try again in a few minutes.";
