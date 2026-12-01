import { audit } from "@/server/audit";
import { purgeAuditLogs } from "@/services/audit";
import { purgeErrors } from "@/services/errors";
import {
  deleteExpiredSessionsAndTokens,
  deleteOldNotifications,
} from "@/services/maintenance";
import { getSetting } from "@/services/settings";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);

type JobResult = Record<string, number | string>;

interface JobDefinition {
  description: string;
  run: () => Promise<JobResult>;
}

/**
 * Scheduled jobs, triggered by `POST /api/cron/<name>` (or `all`). Keep each
 * job idempotent and batch-safe: a scheduler may fire twice or overlap.
 */
export const JOBS = {
  "expired-sessions": {
    description: "Delete expired user/admin sessions and auth tokens",
    run: deleteExpiredSessionsAndTokens,
  },
  "notification-retention": {
    description: "Delete personal notifications past their retention",
    run: async (): Promise<JobResult> => {
      const days = await getSetting("notificationRetentionDays");
      if (!days) return { skipped: "retention disabled" };
      return { deleted: await deleteOldNotifications(daysAgo(days)) };
    },
  },
  "audit-retention": {
    description: "Purge audit log entries past their retention",
    run: async (): Promise<JobResult> => {
      const days = await getSetting("auditLogRetentionDays");
      if (!days) return { skipped: "retention disabled" };
      const olderThan = daysAgo(days);
      const deleted = await purgeAuditLogs(olderThan);
      if (deleted) {
        await audit({
          action: "audit.purge",
          actor: { type: "system" },
          metadata: {
            retentionDays: days,
            olderThan: olderThan.toISOString(),
            deleted,
          },
        });
      }
      return { deleted };
    },
  },
  "error-retention": {
    description: "Delete error events and stale error groups past retention",
    run: async (): Promise<JobResult> => {
      const days = await getSetting("errorLogRetentionDays");
      if (!days) return { skipped: "retention disabled" };
      return purgeErrors(daysAgo(days));
    },
  },
} satisfies Record<string, JobDefinition>;

export type JobName = keyof typeof JOBS;

export function isJobName(name: string): name is JobName {
  return Object.hasOwn(JOBS, name);
}
