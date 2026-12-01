"use server";

import { z } from "zod";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { logger } from "@/lib/logger";
import { adminActor, audit } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import { deleteBroadcast, sendNotification } from "@/services/notifications";
import {
  sendNotificationSchema,
  type SendNotificationInput,
} from "@/validations/notifications";

export interface AdminNotificationActionState {
  error?: string;
  success?: string;
}

export async function adminSendNotification(
  input: SendNotificationInput,
): Promise<AdminNotificationActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "notifications.send")) return { error: PERMISSION_DENIED };

  const parsed = sendNotificationSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const sent = await sendNotification(parsed.data, admin.id);
  if (!sent) return { error: "None of the selected users are active" };

  logger.info("Admin sent notification", {
    adminId: admin.id,
    audience: parsed.data.audience,
    recipientCount: sent.recipientCount,
  });
  await audit({
    action: "notification.send",
    actor: adminActor(admin),
    target: { type: "notification", id: sent.id, label: parsed.data.title },
    metadata: {
      audience: parsed.data.audience,
      recipientCount: sent.recipientCount,
    },
  });

  const who =
    parsed.data.audience === "all"
      ? "all users"
      : `${sent.recipientCount} ${sent.recipientCount === 1 ? "user" : "users"}`;
  return { success: `Notification sent to ${who}` };
}

export async function adminDeleteNotification(
  id: string,
): Promise<AdminNotificationActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "notifications.send")) return { error: PERMISSION_DENIED };
  if (!z.string().uuid().safeParse(id).success) {
    return { error: "Invalid input" };
  }

  const deleted = await deleteBroadcast(id);
  if (!deleted) return { error: "Notification not found" };

  await audit({
    action: "notification.delete",
    actor: adminActor(admin),
    target: { type: "notification", id, label: deleted.title },
    metadata: {
      audience: deleted.audience,
      recipientCount: deleted.recipientCount,
    },
  });
  return { success: "Notification deleted for everyone" };
}
