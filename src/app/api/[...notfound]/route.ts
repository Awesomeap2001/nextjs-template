import { type NextRequest } from "next/server";

import { logger } from "@/lib/logger";
import { apiError } from "@/server/api";

/**
 * Catch-all 404 for the API. Any `/api/*` path without a more specific route
 * handler lands here (specific routes always win over this catch-all), so the
 * client always gets the standard envelope instead of Next's HTML 404 page.
 * Express equivalent of the trailing `app.use((req, res) => res.status(404)...)`.
 */
function notFound(req: NextRequest) {
  logger.warn(`No API route: ${req.method} ${req.nextUrl.pathname}`);
  return apiError(`Cannot ${req.method} ${req.nextUrl.pathname}`, 404);
}

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const PATCH = notFound;
export const DELETE = notFound;
export const HEAD = notFound;
export const OPTIONS = notFound;
