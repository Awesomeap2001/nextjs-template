import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  notExists,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import {
  notificationLink,
  SYSTEM_NOTIFICATIONS,
  type SystemNotificationType,
} from "@/constants/notifications";
import { db } from "@/server/db";
import {
  admins,
  notificationBroadcastReads,
  notificationBroadcasts,
  notifications,
  users,
} from "@/server/db/schema";
import {
  type ListMyNotificationsQuery,
  type ListSentNotificationsQuery,
  type MarkNotificationReadInput,
  type SendNotificationInput,
} from "@/validations/notifications";

/**
 * A user's feed = their personal rows ∪ "all" broadcasts sent since they
 * joined. `since` is the user's `createdAt`, so new accounts don't inherit
 * old announcements. Every query is scoped by the caller's `userId`.
 */
type Viewer = { userId: string; since: Date };

const reads = notificationBroadcastReads;
const broadcasts = notificationBroadcasts;

function visibleBroadcasts({ since }: Viewer): SQL {
  return and(eq(broadcasts.audience, "all"), gte(broadcasts.createdAt, since))!;
}

function readJoin({ userId }: Viewer): SQL {
  return and(eq(reads.broadcastId, broadcasts.id), eq(reads.userId, userId))!;
}

function unreadBroadcast(viewer: Viewer): SQL {
  return notExists(
    db
      .select({ one: sql`1` })
      .from(reads)
      .where(readJoin(viewer)),
  );
}

export async function createNotification(
  userId: string,
  type: SystemNotificationType,
) {
  const { title, body, link } = SYSTEM_NOTIFICATIONS[type];
  await db.insert(notifications).values({ userId, type, title, body, link });
}

/**
 * Keyset-paginated feed for "load more". Ordered by id — uuidv7 is
 * time-ordered — so `id < cursor` stays stable while new items arrive or
 * read ones drop out of the unread filter (offsets would skip/duplicate).
 */
export async function listMyNotifications(
  viewer: Viewer,
  { limit, cursor, unread }: ListMyNotificationsQuery,
) {
  const personalWhere = and(
    eq(notifications.userId, viewer.userId),
    unread ? isNull(notifications.readAt) : undefined,
    cursor ? lt(notifications.id, cursor) : undefined,
  );
  const broadcastWhere = and(
    visibleBroadcasts(viewer),
    unread ? isNull(reads.readAt) : undefined,
    cursor ? lt(broadcasts.id, cursor) : undefined,
  );

  const personal = db
    .select({
      id: notifications.id,
      kind: sql<"personal" | "broadcast">`'personal'`.as("kind"),
      type: notifications.type,
      title: notifications.title,
      body: notifications.body,
      link: notifications.link,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(personalWhere);

  const broadcast = db
    .select({
      id: broadcasts.id,
      kind: sql<"personal" | "broadcast">`'broadcast'`.as("kind"),
      type: sql<string>`'announcement'`.as("type"),
      title: broadcasts.title,
      body: broadcasts.body,
      link: broadcasts.link,
      readAt: reads.readAt,
      createdAt: broadcasts.createdAt,
    })
    .from(broadcasts)
    .leftJoin(reads, readJoin(viewer))
    .where(broadcastWhere);

  // One extra row tells us whether another page exists, without a count query.
  const rows = await unionAll(personal, broadcast)
    .orderBy(desc(sql`"id"`))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const page = (hasMore ? rows.slice(0, limit) : rows).map((row) => ({
    ...row,
    link: notificationLink(row.type, row.link),
  }));
  return {
    rows: page,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export type MyNotification = Awaited<
  ReturnType<typeof listMyNotifications>
>["rows"][number];

/** The polled number — two indexed counts. */
export async function countUnread(viewer: Viewer) {
  const [personal, broadcast] = await Promise.all([
    db
      .select({ value: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, viewer.userId),
          isNull(notifications.readAt),
        ),
      ),
    db
      .select({ value: count() })
      .from(broadcasts)
      .where(and(visibleBroadcasts(viewer), unreadBroadcast(viewer))),
  ]);
  return (personal[0]?.value ?? 0) + (broadcast[0]?.value ?? 0);
}

export async function markRead(
  viewer: Viewer,
  { kind, id }: MarkNotificationReadInput,
) {
  if (kind === "personal") {
    // Ownership is part of the WHERE — another user's id simply matches nothing.
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.id, id),
          eq(notifications.userId, viewer.userId),
          isNull(notifications.readAt),
        ),
      );
    return;
  }

  const [visible] = await db
    .select({ id: broadcasts.id })
    .from(broadcasts)
    .where(and(eq(broadcasts.id, id), visibleBroadcasts(viewer)))
    .limit(1);
  if (!visible) return;
  await db
    .insert(reads)
    .values({ broadcastId: id, userId: viewer.userId })
    .onConflictDoNothing();
}

export async function markAllRead(viewer: Viewer) {
  await Promise.all([
    db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.userId, viewer.userId),
          isNull(notifications.readAt),
        ),
      ),
    db
      .insert(reads)
      .select((qb) =>
        qb
          .select({
            broadcastId: broadcasts.id,
            userId: sql`${viewer.userId}::uuid`.as("userId"),
            readAt: sql`now()`.as("readAt"),
          })
          .from(broadcasts)
          .where(and(visibleBroadcasts(viewer), unreadBroadcast(viewer))),
      )
      .onConflictDoNothing(),
  ]);
}

/**
 * One admin send. "selected" keeps only existing, non-deleted users and
 * writes their personal rows; "all" is a single row. Returns null when no
 * selected user is still active.
 */
export async function sendNotification(
  input: SendNotificationInput,
  sentBy: string,
) {
  const { title, body, audience, userIds } = input;
  const link = input.link ?? null;

  return db.transaction(async (tx) => {
    let recipients: string[] = [];
    if (audience === "selected") {
      const rows = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(inArray(users.id, userIds), isNull(users.deletedAt)));
      recipients = rows.map((row) => row.id);
      if (!recipients.length) return null;
    }
    const recipientCount =
      audience === "selected"
        ? recipients.length
        : ((
            await tx
              .select({ value: count() })
              .from(users)
              .where(isNull(users.deletedAt))
          )[0]?.value ?? 0);

    const [broadcast] = await tx
      .insert(broadcasts)
      .values({ title, body, link, audience, recipientCount, sentBy })
      .returning({ id: broadcasts.id });
    if (!broadcast) throw new Error("Could not create notification");

    if (recipients.length) {
      await tx.insert(notifications).values(
        recipients.map((userId) => ({
          userId,
          type: "announcement",
          title,
          body,
          link,
          broadcastId: broadcast.id,
        })),
      );
    }
    return { id: broadcast.id, recipientCount };
  });
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function listSentNotifications({
  page,
  pageSize,
  search,
}: ListSentNotificationsQuery) {
  const where = search
    ? or(
        ilike(broadcasts.title, `%${escapeLike(search)}%`),
        ilike(broadcasts.body, `%${escapeLike(search)}%`),
      )
    : undefined;

  // "all" sends count read receipts; "selected" sends count read personal rows.
  const readCount = sql<number>`case when ${broadcasts.audience} = 'all'
    then (select count(*)::int from ${reads} where ${reads.broadcastId} = ${broadcasts.id})
    else (select count(*)::int from ${notifications} where ${notifications.broadcastId} = ${broadcasts.id} and ${notifications.readAt} is not null)
  end`;

  const [rows, totals] = await Promise.all([
    db
      .select({
        id: broadcasts.id,
        title: broadcasts.title,
        body: broadcasts.body,
        link: broadcasts.link,
        audience: broadcasts.audience,
        recipientCount: broadcasts.recipientCount,
        readCount,
        createdAt: broadcasts.createdAt,
        senderName: admins.name,
        senderEmail: admins.email,
      })
      .from(broadcasts)
      .leftJoin(admins, eq(admins.id, broadcasts.sentBy))
      .where(where)
      .orderBy(desc(broadcasts.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(broadcasts).where(where),
  ]);

  return { rows, totalCount: totals[0]?.value ?? 0 };
}

/** Removes the send for everyone — personal rows and read receipts cascade. */
export async function deleteBroadcast(id: string) {
  const [row] = await db
    .delete(broadcasts)
    .where(eq(broadcasts.id, id))
    .returning({
      title: broadcasts.title,
      audience: broadcasts.audience,
      recipientCount: broadcasts.recipientCount,
    });
  return row ?? null;
}
