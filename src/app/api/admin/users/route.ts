import { type NextRequest } from "next/server";

import { listUsers } from "@/services/user";
import { listUsersQuerySchema } from "@/validations/admin";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";

/**
 * HTTP entry point for the client-side admin users table (TanStack Query
 * fetches this). `withAdminHandler` = error boundary + admin session check
 * (the route still guards itself — the proxy's `/api/admin` check is only
 * defense in depth).
 */
export const GET = withAdminHandler(
  async (req: NextRequest) => {
    const parsed = listUsersQuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams),
    );
    if (!parsed.success) {
      throw HttpError.badRequest("Invalid query", parsed.error.flatten());
    }

    const result = await listUsers(parsed.data);
    return apiSuccess(result, "Users fetched");
    // The notification recipient picker searches users too.
  },
  ["users.view", "notifications.send"],
);
