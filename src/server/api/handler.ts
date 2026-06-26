import { type NextRequest } from "next/server";
import { ZodError } from "zod";

import { logger } from "@/lib/logger";
import { ApiError } from "./errors";
import { apiError } from "./response";

type RouteHandler<Ctx = unknown> = (
  req: NextRequest,
  ctx: Ctx,
) => Response | Promise<Response>;

/**
 * Express-style error boundary for route handlers. Wrap a handler and `throw`
 * inside it instead of building error responses by hand:
 *
 * ```ts
 * export const GET = withErrorHandler(async (req) => {
 *   if (!session) throw HttpError.unauthorized();
 *   return apiSuccess(data);
 * });
 * ```
 *
 * - `ApiError` → its `statusCode` + message envelope.
 * - `ZodError` → 400 with the flattened issues in `data`.
 * - anything else → logged with stack, generic 500 (internals never leak).
 *
 * For dynamic routes, pass the context type:
 * `withErrorHandler<{ params: Promise<{ id: string }> }>(...)`.
 */
export function withErrorHandler<Ctx = unknown>(
  handler: RouteHandler<Ctx>,
): RouteHandler<Ctx> {
  return async (req, ctx) => {
    const route = `${req.method} ${req.nextUrl.pathname}`;
    try {
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof ApiError) {
        logger.warn(`${route} → ${err.statusCode} ${err.message}`);
        return apiError(err.message, err.statusCode, err.details);
      }
      if (err instanceof ZodError) {
        logger.warn(`${route} → 400 validation failed`, err.flatten());
        return apiError("Validation failed", 400, err.flatten());
      }
      logger.error(`${route} → 500 unhandled`, err);
      return apiError("Internal server error", 500);
    }
  };
}
