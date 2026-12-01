import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { listAuditLogs } from "@/services/audit";
import { listAuditLogsQuerySchema } from "@/validations/audit";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listAuditLogsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  return apiSuccess(await listAuditLogs(parsed.data), "Audit log fetched");
}, "audit.view");
