import {
  and,
  count,
  countDistinct,
  desc,
  gt,
  gte,
  isNull,
  sql,
} from "drizzle-orm";

import { APP_TIMEZONE, formatDateTime } from "@/lib/date";
import { db } from "@/server/db";
import { admins, contactMessages, sessions, users } from "@/server/db/schema";
import { getMediaUrl } from "@/server/storage";

const DAY_MS = 24 * 60 * 60 * 1000;
export const SIGNUP_CHART_DAYS = 14;

export async function getDashboardStats() {
  const now = Date.now();
  // ISO strings, not Dates: postgres-js can't bind a raw Date inside an `sql` template.
  const weekAgo = new Date(now - 7 * DAY_MS).toISOString();
  const twoWeeksAgo = new Date(now - 14 * DAY_MS).toISOString();
  const live = isNull(users.deletedAt);

  const [userTotals, adminTotals, messageTotals, sessionTotals] =
    await Promise.all([
      db
        .select({
          total: count(),
          verified: count(users.emailVerified),
          thisWeek:
            sql<number>`count(*) filter (where ${users.createdAt} >= ${weekAgo})`.mapWith(
              Number,
            ),
          lastWeek:
            sql<number>`count(*) filter (where ${users.createdAt} >= ${twoWeeksAgo} and ${users.createdAt} < ${weekAgo})`.mapWith(
              Number,
            ),
        })
        .from(users)
        .where(live),
      db
        .select({ total: count(), withTotp: count(admins.totpEnabledAt) })
        .from(admins),
      db
        .select({
          total: count(),
          unread:
            sql<number>`count(*) filter (where ${contactMessages.status} = 'new')`.mapWith(
              Number,
            ),
        })
        .from(contactMessages),
      db
        .select({ users: countDistinct(sessions.userId) })
        .from(sessions)
        .where(gt(sessions.expires, new Date())),
    ]);

  return {
    users: userTotals[0] ?? { total: 0, verified: 0, thisWeek: 0, lastWeek: 0 },
    admins: adminTotals[0] ?? { total: 0, withTotp: 0 },
    messages: messageTotals[0] ?? { total: 0, unread: 0 },
    activeUsers: sessionTotals[0]?.users ?? 0,
  };
}

/** Daily sign-ups for the last N days, bucketed by the app timezone's calendar days (zero-filled). */
export async function getSignupsByDay(days = SIGNUP_CHART_DAYS) {
  const day = sql<string>`to_char(${users.createdAt} at time zone ${APP_TIMEZONE}, 'YYYY-MM-DD')`;
  const since = new Date(Date.now() - (days + 1) * DAY_MS);

  const rows = await db
    .select({ day, value: count() })
    .from(users)
    .where(and(isNull(users.deletedAt), gte(users.createdAt, since)))
    // Ordinal, not `day`: the timezone is a bound param, so Postgres would see the SELECT and GROUP BY copies as different expressions.
    .groupBy(sql`1`);

  const byDay = new Map(rows.map((r) => [r.day, r.value]));
  const today = new Date();
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today.getTime() - (days - 1 - i) * DAY_MS);
    const key = formatDateTime(date, "yyyy-MM-dd");
    return {
      day: key,
      label: formatDateTime(date, "dd MMM"),
      value: byDay.get(key) ?? 0,
    };
  });
}

export async function getRecentUsers(limit = 5) {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      image: users.image,
      emailVerified: users.emailVerified,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(isNull(users.deletedAt))
    .orderBy(desc(users.id))
    .limit(limit);

  return rows.map((row) => ({ ...row, image: getMediaUrl(row.image) }));
}

export function getRecentMessages(limit = 5) {
  return db
    .select({
      id: contactMessages.id,
      name: contactMessages.name,
      subject: contactMessages.subject,
      status: contactMessages.status,
      createdAt: contactMessages.createdAt,
    })
    .from(contactMessages)
    .orderBy(desc(contactMessages.createdAt))
    .limit(limit);
}
