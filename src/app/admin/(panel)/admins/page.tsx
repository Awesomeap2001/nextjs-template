import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { AdminsTable } from "./admins-table";

export const metadata: Metadata = {
  title: "Admins",
  description: "Create and manage admin accounts.",
};

export default async function AdminsPage() {
  const current = await requirePermission("admins.view");

  return (
    <AdminsTable
      currentAdminId={current.id}
      canManage={can(current, "admins.manage")}
      currentRole={current.role}
    />
  );
}
