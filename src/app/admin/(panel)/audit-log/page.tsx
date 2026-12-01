import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { getSetting } from "@/services/settings";
import { AuditLogTable } from "./audit-log-table";

export const metadata: Metadata = {
  title: "Audit log",
  description: "Admin actions and security events across the app.",
};

export default async function AdminAuditLogPage() {
  const admin = await requirePermission("audit.view");
  const retentionDays = await getSetting("auditLogRetentionDays");
  return (
    <AuditLogTable
      canPurge={can(admin, "audit.purge")}
      retentionDays={retentionDays}
    />
  );
}
