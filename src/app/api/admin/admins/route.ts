import { type NextRequest } from "next/server";

import { listAdmins } from "@/services/admin";
import { listAdminsQuerySchema } from "@/validations/admin";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listAdminsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  const result = await listAdmins(parsed.data);
  return apiSuccess(result, "Admins fetched");
}, "admins.view");
