import { type NextRequest } from "next/server";

import { CSV_EXPORT_MAX_ROWS } from "@/constants";
import { toCsv } from "@/lib/csv";
import { toCalendarDay } from "@/lib/date";
import { csvResponse, HttpError, withAdminHandler } from "@/server/api";
import { adminActor, audit } from "@/server/audit";
import { exportUsers } from "@/services/user";
import { listUsersQuerySchema } from "@/validations/admin";

/** CSV of every user matching the table's current filters and sort. */
export const GET = withAdminHandler(async (req: NextRequest, _ctx, admin) => {
  const parsed = listUsersQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }

  // Paging params are accepted (same schema as the listing) but ignored.
  const filters = parsed.data;
  const rows = await exportUsers(filters, CSV_EXPORT_MAX_ROWS);
  const truncated = rows.length > CSV_EXPORT_MAX_ROWS;
  if (truncated) rows.length = CSV_EXPORT_MAX_ROWS;

  const csv = toCsv(
    [
      "ID",
      "Name",
      "Email",
      "Email verified at",
      "Date of birth",
      "Created at",
      "Updated at",
    ],
    rows.map((u) => [
      u.id,
      u.name,
      u.email,
      u.emailVerified,
      u.dob,
      u.createdAt,
      u.updatedAt,
    ]),
  );

  // Exports carry personal data in bulk, so they're audited like mutations.
  await audit({
    action: "user.export",
    actor: adminActor(admin),
    metadata: {
      filters: { ...filters, page: undefined, pageSize: undefined },
      rows: rows.length,
      truncated,
    },
  });

  return csvResponse(csv, `users-${toCalendarDay(new Date())}.csv`, truncated);
}, "users.view");
