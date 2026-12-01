import { timingSafeEqual } from "node:crypto";
import { type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { captureError } from "@/server/error-tracking";
import { isJobName, JOBS, type JobName } from "@/server/jobs";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: NextRequest) {
  const secret = env.CRON_SECRET;
  const header = req.headers.get("authorization") ?? "";
  if (!secret || !header.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice(7));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function runJob(name: JobName) {
  const started = performance.now();
  const result = await JOBS[name].run();
  const durationMs = Math.round(performance.now() - started);
  logger.info(`Cron job ${name} finished`, { durationMs, ...result });
  return { job: name, durationMs, result };
}

/**
 * Scheduled-job trigger. `POST /api/cron/<job>` (or `all`) with
 * `Authorization: Bearer $CRON_SECRET`. GET is accepted too because Vercel
 * Cron only sends GET (with that same header).
 */
const handler = withErrorHandler<{ params: Promise<{ job: string }> }>(
  async (req, { params }) => {
    // Disabled without a secret, and indistinguishable from a missing route.
    if (!env.CRON_SECRET) throw HttpError.notFound();
    if (!authorized(req)) throw HttpError.unauthorized();

    const { job } = await params;
    if (job === "all") {
      const runs = [];
      // Sequential so one slow job can't starve the DB pool; one failure
      // doesn't stop the rest.
      for (const name of Object.keys(JOBS) as JobName[]) {
        try {
          runs.push(await runJob(name));
        } catch (err) {
          logger.error(`Cron job ${name} failed`, err);
          await captureError(err, {
            source: "api",
            method: req.method,
            path: req.nextUrl.pathname,
            metadata: { job: name },
          });
          runs.push({ job: name, failed: true });
        }
      }
      return apiSuccess(runs, "Jobs finished");
    }
    if (!isJobName(job)) throw HttpError.notFound(`Unknown job "${job}"`);
    return apiSuccess(await runJob(job), "Job finished");
  },
);

export { handler as GET, handler as POST };
