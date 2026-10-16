import { apiSuccess, withErrorHandler } from "@/server/api";
import { countUnread } from "@/services/notifications";

import { requireViewer } from "../viewer";

// Polled by every signed-in tab (~1/min) — keep it to the two indexed counts.
export const GET = withErrorHandler(async () => {
  const viewer = await requireViewer();
  return apiSuccess({ count: await countUnread(viewer) }, "Unread count");
});
