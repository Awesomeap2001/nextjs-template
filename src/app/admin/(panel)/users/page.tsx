import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { UsersTable } from "./users-table";

export const metadata: Metadata = {
  title: "Users",
  description: "Browse and manage registered users.",
};

export default async function AdminUsersPage() {
  const admin = await requirePermission("users.view");
  return (
    <UsersTable
      canManage={can(admin, "users.manage")}
      canImpersonate={can(admin, "users.impersonate")}
    />
  );
}
