import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { listErrorGroups } from "@/services/errors";
import { listErrorGroupsQuerySchema } from "@/validations/errors";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listErrorGroupsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }
  return apiSuccess(await listErrorGroups(parsed.data), "Errors fetched");
}, "errors.view");
