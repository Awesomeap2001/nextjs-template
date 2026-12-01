import { type NextRequest } from "next/server";

import { listContactMessages } from "@/services/contact";
import { listContactMessagesQuerySchema } from "@/validations/contact";
import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listContactMessagesQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  const result = await listContactMessages(parsed.data);
  return apiSuccess(result, "Messages fetched");
}, "messages.view");
