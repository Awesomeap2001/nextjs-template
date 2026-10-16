import { sql } from "drizzle-orm";

import { logger } from "@/lib/logger";
import { apiError, apiSuccess, withErrorHandler } from "@/server/api";
import { db } from "@/server/db";

export const dynamic = "force-dynamic";

const DB_TIMEOUT_MS = 3000;

async function pingDatabase() {
  const started = performance.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // A hung pool would otherwise hold the probe open until the monitor's own timeout.
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`timed out after ${DB_TIMEOUT_MS}ms`)),
          DB_TIMEOUT_MS,
        );
      }),
    ]);
    return { status: "up", latencyMs: Math.round(performance.now() - started) };
  } catch (err) {
    logger.error("Health check: database unreachable", err);
    return { status: "down", latencyMs: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Readiness probe: 200 when the app can serve traffic, 503 when a dependency is
 * down. Public and unauthenticated, so it reports status only — failure details
 * go to the logs, never the response. Liveness lives at `/api/health/live`.
 */
export const GET = withErrorHandler(async () => {
  const checks = { database: await pingDatabase() };
  const healthy = Object.values(checks).every((c) => c.status === "up");

  const res = healthy
    ? apiSuccess({ status: "ok", checks }, "Healthy")
    : apiError("Unhealthy", 503, { status: "error", checks });
  res.headers.set("Cache-Control", "no-store");
  return res;
});

export const HEAD = GET;
