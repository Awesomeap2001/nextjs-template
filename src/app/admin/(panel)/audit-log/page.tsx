import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { getSetting } from "@/services/settings";
import { AuditLogTable } from "./audit-log-table";

export const metadata: Metadata = {
  title: "Audit log",
  description: "Admin actions and security events across the app.",
};

export default async function AdminAuditLogPage() {
  const admin = await requireAdmin();
  const retentionDays = await getSetting("auditLogRetentionDays");
  return (
    <AuditLogTable
      canPurge={admin.role === "superadmin"}
      retentionDays={retentionDays}
    />
  );
}
