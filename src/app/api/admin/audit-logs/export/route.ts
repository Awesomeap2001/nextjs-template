import { type NextRequest } from "next/server";

import { CSV_EXPORT_MAX_ROWS } from "@/constants";
import { auditActionLabel } from "@/constants/audit";
import { toCsv } from "@/lib/csv";
import { toCalendarDay } from "@/lib/date";
import { csvResponse, HttpError, withAdminHandler } from "@/server/api";
import { adminActor, audit } from "@/server/audit";
import { exportAuditLogs } from "@/services/audit";
import { listAuditLogsQuerySchema } from "@/validations/audit";

/** CSV of every audit entry matching the log's current filters. */
export const GET = withAdminHandler(async (req: NextRequest, _ctx, admin) => {
  const parsed = listAuditLogsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  // Paging params are accepted (same schema as the listing) but ignored.
  const filters = parsed.data;
  const rows = await exportAuditLogs(filters, CSV_EXPORT_MAX_ROWS);
  const truncated = rows.length > CSV_EXPORT_MAX_ROWS;
  if (truncated) rows.length = CSV_EXPORT_MAX_ROWS;

  const csv = toCsv(
    [
      "ID",
      "Time",
      "Action",
      "Action label",
      "Actor type",
      "Actor ID",
      "Actor",
      "Target type",
      "Target ID",
      "Target",
      "IP",
      "User agent",
      "Metadata",
    ],
    rows.map((e) => [
      e.id,
      e.createdAt,
      e.action,
      auditActionLabel(e.action),
      e.actorType,
      e.actorId,
      e.actorLabel,
      e.targetType,
      e.targetId,
      e.targetLabel,
      e.ip,
      e.userAgent,
      e.metadata ? JSON.stringify(e.metadata) : null,
    ]),
  );

  await audit({
    action: "audit.export",
    actor: adminActor(admin),
    metadata: {
      filters: { ...filters, page: undefined, pageSize: undefined },
      rows: rows.length,
      truncated,
    },
  });

  return csvResponse(
    csv,
    `audit-log-${toCalendarDay(new Date())}.csv`,
    truncated,
  );
}, "audit.view");
