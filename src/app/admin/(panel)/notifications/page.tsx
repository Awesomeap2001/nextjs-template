import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { NotificationsTable } from "./notifications-table";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Send in-app notifications to users and review past sends.",
};

export default async function AdminNotificationsPage() {
  await requireAdmin();
  return <NotificationsTable />;
}
