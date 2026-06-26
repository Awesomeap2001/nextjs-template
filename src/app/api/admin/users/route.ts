import { type NextRequest } from "next/server";

import { getAdminSession } from "@/server/auth/admin";
import { listUsers } from "@/services/user";
import { listUsersQuerySchema } from "@/validations/admin";
import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";

/**
 * HTTP entry point for the client-side admin users table (TanStack Query fetches
 * this). Guards itself — `proxy.ts` only gates `/admin/*`, not `/api`. Wrapped in
 * `withErrorHandler` so thrown `HttpError`s become standard envelopes and any
 * unexpected error is logged + returned as a 500.
 */
export const GET = withErrorHandler(async (req: NextRequest) => {
  const admin = await getAdminSession();
  if (!admin) throw HttpError.unauthorized();

  const parsed = listUsersQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  const result = await listUsers(parsed.data);
  return apiSuccess(result, "Users fetched");
});
