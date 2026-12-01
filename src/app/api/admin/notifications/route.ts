import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { listSentNotifications } from "@/services/notifications";
import { listSentNotificationsQuerySchema } from "@/validations/notifications";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listSentNotificationsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }
  return apiSuccess(
    await listSentNotifications(parsed.data),
    "Sent notifications fetched",
  );
}, "notifications.view");
