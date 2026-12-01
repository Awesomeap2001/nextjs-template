import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { ErrorsTable } from "./errors-table";

export const metadata: Metadata = {
  title: "Errors",
  description: "Server errors grouped by cause, with resolve and ignore.",
};

export default async function AdminErrorsPage() {
  const admin = await requirePermission("errors.view");
  return <ErrorsTable canManage={can(admin, "errors.manage")} />;
}
