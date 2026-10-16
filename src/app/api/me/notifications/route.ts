import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withErrorHandler } from "@/server/api";
import { listMyNotifications } from "@/services/notifications";
import { listMyNotificationsQuerySchema } from "@/validations/notifications";

import { requireViewer } from "./viewer";

export const GET = withErrorHandler(async (req: NextRequest) => {
  const viewer = await requireViewer();
  const parsed = listMyNotificationsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }
  return apiSuccess(
    await listMyNotifications(viewer, parsed.data),
    "Notifications fetched",
  );
});
