"use server";

import { auth } from "@/server/auth";
import { markAllRead, markRead } from "@/services/notifications";
import { getUserById } from "@/services/user";
import {
  markNotificationReadSchema,
  type MarkNotificationReadInput,
} from "@/validations/notifications";

export interface NotificationActionState {
  error?: string;
}

type ViewerResult =
  | { status: "ok"; viewer: { userId: string; since: Date } }
  | { status: "impersonating" }
  | { status: "signed-out" };

/** Impersonation is view-as: an admin must never clear the user's unread notifications. */
async function writableViewer(): Promise<ViewerResult> {
  const session = await auth();
  if (!session?.user) return { status: "signed-out" };
  if (session.user.impersonatedBy) return { status: "impersonating" };
  const user = await getUserById(session.user.id);
  if (!user) return { status: "signed-out" };
  return { status: "ok", viewer: { userId: user.id, since: user.createdAt } };
}

export async function markNotificationRead(
  input: MarkNotificationReadInput,
): Promise<NotificationActionState> {
  const parsed = markNotificationReadSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  const result = await writableViewer();
  if (result.status === "signed-out")
    return { error: "You are not signed in." };
  if (result.status === "ok") await markRead(result.viewer, parsed.data);
  return {};
}

export async function markAllNotificationsRead(): Promise<NotificationActionState> {
  const result = await writableViewer();
  if (result.status === "signed-out")
    return { error: "You are not signed in." };
  if (result.status === "ok") await markAllRead(result.viewer);
  return {};
}
