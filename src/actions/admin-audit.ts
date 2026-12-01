"use server";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { logger } from "@/lib/logger";
import { adminActor, audit } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import { purgeAuditLogs } from "@/services/audit";
import { getSetting } from "@/services/settings";

export interface AdminAuditActionState {
  error?: string;
  success?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Delete entries older than the retention setting. Needs `audit.purge`; the purge is itself audited. */
export async function adminPurgeAuditLogs(): Promise<AdminAuditActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "audit.purge")) return { error: PERMISSION_DENIED };

  const retentionDays = await getSetting("auditLogRetentionDays");
  if (!retentionDays) {
    return { error: "Retention is set to keep entries forever" };
  }

  const olderThan = new Date(Date.now() - retentionDays * DAY_MS);
  const deleted = await purgeAuditLogs(olderThan);
  logger.info("Audit log purged", { adminId: admin.id, deleted });
  await audit({
    action: "audit.purge",
    actor: adminActor(admin),
    metadata: { retentionDays, olderThan: olderThan.toISOString(), deleted },
  });

  return {
    success: deleted
      ? `Purged ${deleted} ${deleted === 1 ? "entry" : "entries"}`
      : "Nothing older than the retention period",
  };
}
