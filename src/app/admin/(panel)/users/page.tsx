import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { UsersTable } from "./users-table";

export const metadata: Metadata = {
  title: "Users",
  description: "Browse and manage registered users.",
};

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  return <UsersTable canImpersonate={admin.role === "superadmin"} />;
}
