import { after, type NextRequest } from "next/server";
import { ZodError } from "zod";

import { can, type AdminPermission } from "@/constants/rbac";
import { logger } from "@/lib/logger";
import { getAdminSession } from "@/server/auth/admin";
import { captureError } from "@/server/error-tracking";
import { type AdminTokenPayload } from "@/server/auth/admin-token";
import {
  verifyApiAccessToken,
  type ApiAccessPayload,
} from "@/server/auth/api-token";
import { ApiError, HttpError } from "./errors";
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
      after(() =>
        captureError(err, {
          source: "api",
          method: req.method,
          path: req.nextUrl.pathname,
        }),
      );
      return apiError("Internal server error", 500);
    }
  };
}

type AdminRouteHandler<Ctx = unknown> = (
  req: NextRequest,
  ctx: Ctx,
  admin: AdminTokenPayload,
) => Response | Promise<Response>;

/**
 * `withErrorHandler` + admin session check — the equivalent of an Express
 * `isAdmin` router middleware. Use it for EVERY route under `/api/admin/**`
 * so an auth check can't be forgotten; the handler receives the verified
 * session as its third argument. Pass a permission (or a list, any of which
 * suffices) to also require it — 403 otherwise.
 *
 * ```ts
 * export const GET = withAdminHandler(async (req, _ctx, admin) => {
 *   return apiSuccess(await someService());
 * }, "users.view");
 * ```
 */
export function withAdminHandler<Ctx = unknown>(
  handler: AdminRouteHandler<Ctx>,
  permission?: AdminPermission | AdminPermission[],
): RouteHandler<Ctx> {
  return withErrorHandler<Ctx>(async (req, ctx) => {
    const admin = await getAdminSession();
    if (!admin) throw HttpError.unauthorized();
    const required = permission ? [permission].flat() : [];
    if (required.length && !required.some((p) => can(admin, p))) {
      throw HttpError.forbidden();
    }
    return handler(req, ctx, admin);
  });
}

type UserRouteHandler<Ctx = unknown> = (
  req: NextRequest,
  ctx: Ctx,
  user: ApiAccessPayload,
) => Response | Promise<Response>;

/**
 * `withErrorHandler` + Bearer access-token check, for token-authenticated
 * routes (`/api/v1/**` consumed by mobile/non-browser clients). Signature
 * verify only — no DB — so a revoked session survives at most the access
 * token's 15-min TTL. Sensitive routes should additionally re-check the
 * session row / re-fetch the user.
 */
export function withUserHandler<Ctx = unknown>(
  handler: UserRouteHandler<Ctx>,
): RouteHandler<Ctx> {
  return withErrorHandler<Ctx>(async (req, ctx) => {
    const header = req.headers.get("authorization");
    const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
    const payload = token ? await verifyApiAccessToken(token) : null;
    if (!payload) throw HttpError.unauthorized();
    return handler(req, ctx, payload);
  });
}
