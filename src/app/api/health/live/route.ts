import { apiSuccess } from "@/server/api";

export const dynamic = "force-dynamic";

/**
 * Liveness probe: "the process is up and serving". Deliberately checks no
 * dependencies — if it pinged the DB, a DB outage would make orchestrators
 * restart every healthy app instance at once. Readiness is `/api/health`.
 */
export function GET() {
  const res = apiSuccess({ status: "ok" }, "Alive");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const HEAD = GET;
