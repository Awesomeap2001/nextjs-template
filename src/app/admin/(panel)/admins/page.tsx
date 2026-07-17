import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { AdminsTable } from "./admins-table";

export const metadata: Metadata = {
  title: "Admins",
  description: "Create and manage admin accounts.",
};

export default async function AdminsPage() {
  const current = await requireAdmin();

  return (
    <AdminsTable
      currentAdminId={current.id}
      canManage={current.role === "superadmin"}
    />
  );
}
