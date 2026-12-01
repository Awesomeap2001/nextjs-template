import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { NotificationsTable } from "./notifications-table";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Send in-app notifications to users and review past sends.",
};

export default async function AdminNotificationsPage() {
  const admin = await requirePermission("notifications.view");
  return <NotificationsTable canSend={can(admin, "notifications.send")} />;
}
