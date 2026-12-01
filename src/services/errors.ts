import {
  and,
  count,
  desc,
  eq,
  exists,
  ilike,
  inArray,
  lt,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/server/db";
import { errorEvents, errorGroups } from "@/server/db/schema";
import {
  type ErrorStatus,
  type ListErrorGroupsQuery,
} from "@/validations/errors";

export interface ErrorOccurrence {
  fingerprint: string;
  name: string;
  message: string;
  stack: string | null;
  source: string;
  digest: string | null;
  method: string | null;
  path: string | null;
  metadata: Record<string, unknown> | null;
}

/**
 * Upsert the group (count + last seen; a resolved group reopens) and,
 * unless the group is ignored or `withEvent` is false, store the occurrence.
 */
export async function recordErrorOccurrence(
  occurrence: ErrorOccurrence,
  withEvent: boolean,
) {
  const now = new Date();
  const [group] = await db
    .insert(errorGroups)
    .values({
      fingerprint: occurrence.fingerprint,
      name: occurrence.name,
      message: occurrence.message,
      source: occurrence.source,
      lastPath: occurrence.path,
      firstSeenAt: now,
      lastSeenAt: now,
    })
    .onConflictDoUpdate({
      target: errorGroups.fingerprint,
      set: {
        count: sql`${errorGroups.count} + 1`,
        lastSeenAt: now,
        lastPath: occurrence.path,
        message: occurrence.message,
        status: sql`case when ${errorGroups.status} = 'resolved' then 'open' else ${errorGroups.status} end`,
        resolvedAt: sql`case when ${errorGroups.status} = 'resolved' then null else ${errorGroups.resolvedAt} end`,
        resolvedBy: sql`case when ${errorGroups.status} = 'resolved' then null else ${errorGroups.resolvedBy} end`,
      },
    })
    .returning({ id: errorGroups.id, status: errorGroups.status });

  if (!group || !withEvent || group.status === "ignored") return;

  await db.insert(errorEvents).values({
    groupId: group.id,
    message: occurrence.message,
    stack: occurrence.stack,
    digest: occurrence.digest,
    method: occurrence.method,
    path: occurrence.path,
    metadata: occurrence.metadata,
    createdAt: now,
  });
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function listErrorGroups(params: ListErrorGroupsQuery) {
  const { page, pageSize, status, search } = params;

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(errorGroups.status, status));
  if (search) {
    const pattern = `%${escapeLike(search)}%`;
    conditions.push(
      or(
        ilike(errorGroups.message, pattern),
        ilike(errorGroups.name, pattern),
        ilike(errorGroups.lastPath, pattern),
        // The "Error ID" users see on error pages is the event digest.
        exists(
          db
            .select({ one: sql`1` })
            .from(errorEvents)
            .where(
              and(
                eq(errorEvents.groupId, errorGroups.id),
                eq(errorEvents.digest, search),
              ),
            ),
        ),
      )!,
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: errorGroups.id,
        name: errorGroups.name,
        message: errorGroups.message,
        source: errorGroups.source,
        lastPath: errorGroups.lastPath,
        status: errorGroups.status,
        count: errorGroups.count,
        firstSeenAt: errorGroups.firstSeenAt,
        lastSeenAt: errorGroups.lastSeenAt,
      })
      .from(errorGroups)
      .where(where)
      .orderBy(desc(errorGroups.lastSeenAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(errorGroups).where(where),
  ]);

  return { rows, totalCount: totals[0]?.value ?? 0 };
}

export async function getErrorGroup(id: string, eventLimit = 20) {
  const [group] = await db
    .select()
    .from(errorGroups)
    .where(eq(errorGroups.id, id))
    .limit(1);
  if (!group) return null;

  const events = await db
    .select()
    .from(errorEvents)
    .where(eq(errorEvents.groupId, id))
    .orderBy(desc(errorEvents.createdAt))
    .limit(eventLimit);

  return { ...group, events };
}

export async function setErrorGroupsStatus(
  ids: string[],
  status: ErrorStatus,
  adminId: string,
) {
  const resolved = status === "resolved";
  return db
    .update(errorGroups)
    .set({
      status,
      resolvedAt: resolved ? new Date() : null,
      resolvedBy: resolved ? adminId : null,
    })
    .where(inArray(errorGroups.id, ids))
    .returning({ id: errorGroups.id, message: errorGroups.message });
}

export async function deleteErrorGroup(id: string) {
  const [row] = await db
    .delete(errorGroups)
    .where(eq(errorGroups.id, id))
    .returning({ id: errorGroups.id, message: errorGroups.message });
  return row ?? null;
}

/** Retention: old events, then groups with no occurrence since the cutoff. */
export async function purgeErrors(olderThan: Date) {
  const events = await db
    .delete(errorEvents)
    .where(lt(errorEvents.createdAt, olderThan));
  const groups = await db
    .delete(errorGroups)
    .where(lt(errorGroups.lastSeenAt, olderThan));
  return { events: events.count, groups: groups.count };
}
