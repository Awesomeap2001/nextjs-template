import { type NextRequest } from "next/server";

import { can } from "@/constants/rbac";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { listAdminSessions } from "@/services/admin-session";
import { adminSessionsQuerySchema } from "@/validations/admin";

/**
 * Active sessions for the sessions dialog. Own sessions for any admin;
 * another admin's only with `admins.manage`.
 */
export const GET = withAdminHandler(async (req: NextRequest, _ctx, admin) => {
  const parsed = adminSessionsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  const targetId = parsed.data.adminId ?? admin.id;
  if (targetId !== admin.id && !can(admin, "admins.manage")) {
    throw HttpError.forbidden();
  }

  const rows = await listAdminSessions(targetId);
  return apiSuccess({
    rows: rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      isCurrent: row.id === admin.sessionId,
    })),
  });
});
