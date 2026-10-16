import { after } from "next/server";

import { type SystemNotificationType } from "@/constants/notifications";
import { logger } from "@/lib/logger";
import { createNotification } from "@/services/notifications";

/**
 * Send a system notification. Best-effort like `audit()`: the insert runs
 * after the response, and a failure is logged — a notification must never
 * fail the action that triggered it.
 */
export async function notify(userId: string, type: SystemNotificationType) {
  const write = async () => {
    try {
      await createNotification(userId, type);
    } catch (err) {
      logger.error("Notification write failed", {
        type,
        userId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  try {
    after(write);
  } catch {
    // `after` only exists inside a request; elsewhere write inline.
    await write();
  }
}
