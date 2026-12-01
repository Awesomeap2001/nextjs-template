import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  or,
  type SQL,
} from "drizzle-orm";

import { auditActionsIn } from "@/constants/audit";
import { appDayBounds } from "@/lib/date";
import { db } from "@/server/db";
import { auditLogs } from "@/server/db/schema";
import { type ListAuditLogsQuery } from "@/validations/audit";

export type NewAuditLog = typeof auditLogs.$inferInsert;

export async function insertAuditLog(row: NewAuditLog) {
  await db.insert(auditLogs).values(row);
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

type AuditFilters = Omit<ListAuditLogsQuery, "page" | "pageSize">;

function auditWhere(params: AuditFilters) {
  const {
    search,
    category,
    actorType,
    actorId,
    targetType,
    targetId,
    from,
    to,
  } = params;

  const conditions: SQL[] = [];
  if (category)
    conditions.push(inArray(auditLogs.action, auditActionsIn(category)));
  if (actorType) conditions.push(eq(auditLogs.actorType, actorType));
  if (actorId) conditions.push(eq(auditLogs.actorId, actorId));
  if (targetType) conditions.push(eq(auditLogs.targetType, targetType));
  if (targetId) conditions.push(eq(auditLogs.targetId, targetId));
  if (from) conditions.push(gte(auditLogs.createdAt, appDayBounds(from).start));
  if (to) conditions.push(lt(auditLogs.createdAt, appDayBounds(to).end));
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    conditions.push(
      or(
        ilike(auditLogs.actorLabel, pattern),
        ilike(auditLogs.targetLabel, pattern),
        ilike(auditLogs.action, pattern),
        ilike(auditLogs.ip, pattern),
      )!,
    );
  }
  return conditions.length ? and(...conditions) : undefined;
}

export async function listAuditLogs(params: ListAuditLogsQuery) {
  const { page, pageSize } = params;
  const where = auditWhere(params);

  const [rows, totals] = await Promise.all([
    db
      .select()
      .from(auditLogs)
      .where(where)
      // uuidv7 ids break ties between rows written in the same millisecond.
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(auditLogs).where(where),
  ]);

  return { rows, totalCount: totals[0]?.value ?? 0 };
}

export type AuditLogRow = Awaited<
  ReturnType<typeof listAuditLogs>
>["rows"][number];

/** Same filters as the listing, unpaginated. Fetches `limit + 1` so callers can tell it was capped. */
export function exportAuditLogs(filters: AuditFilters, limit: number) {
  return db
    .select()
    .from(auditLogs)
    .where(auditWhere(filters))
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(limit + 1);
}

/** Retention purge — the only delete this table ever sees. Returns the number of rows removed. */
export async function purgeAuditLogs(olderThan: Date) {
  const result = await db
    .delete(auditLogs)
    .where(lt(auditLogs.createdAt, olderThan));
  return result.count;
}
