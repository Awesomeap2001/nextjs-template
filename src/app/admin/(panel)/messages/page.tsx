import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { MessagesTable } from "./messages-table";

export const metadata: Metadata = {
  title: "Messages",
  description: "Contact-form messages from visitors and users.",
};

export default async function AdminMessagesPage() {
  const admin = await requirePermission("messages.view");
  return <MessagesTable canManage={can(admin, "messages.manage")} />;
}
