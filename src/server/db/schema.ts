import { relations, sql } from "drizzle-orm";
import {
  foreignKey,
  index,
  pgTableCreator,
  primaryKey,
} from "drizzle-orm/pg-core";
import { v7 as uuidv7 } from "uuid";

/**
 * next-auth's `AdapterAccount["type"]`, inlined so drizzle-kit's schema loader
 * doesn't have to resolve the `next-auth/adapters` subpath (not exported by
 * next-auth v5 in a way Node's resolver accepts).
 */
type AdapterAccountType = "oauth" | "oidc" | "email" | "webauthn";

/**
 * This is an example of how to use the multi-project schema feature of Drizzle ORM. Use the same
 * database instance for multiple projects.
 *
 * @see https://orm.drizzle.team/docs/goodies#multi-project-schema
 */
export const createTable = pgTableCreator((name) => `${name}`);

export const posts = createTable(
  "post",
  (d) => ({
    id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
    name: d.varchar({ length: 256 }),
    createdById: d
      .uuid()
      .notNull()
      .references(() => users.id),
    createdAt: d
      .timestamp({ withTimezone: true })
      .$defaultFn(() => /* @__PURE__ */ new Date())
      .notNull(),
    updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
  }),
  (t) => [
    index("created_by_idx").on(t.createdById),
    index("name_idx").on(t.name),
  ],
);

export const users = createTable("user", (d) => ({
  id: d
    .uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  name: d.varchar({ length: 255 }),
  email: d.varchar({ length: 255 }).notNull().unique(),
  // Null until the email is actually verified (OAuth providers set it via the
  // adapter; an admin can set it manually). Do NOT default it — a fresh
  // credentials sign-up hasn't proven the address.
  emailVerified: d.timestamp({
    mode: "date",
    withTimezone: true,
  }),
  image: d.varchar({ length: 255 }),
  // Calendar date ("yyyy-MM-dd"), not a timestamp — a birthday has no timezone.
  dob: d.date({ mode: "string" }),
  passwordHash: d.varchar({ length: 255 }),
  createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
  deletedAt: d.timestamp({ withTimezone: true }),
}));

/**
 * Admins live in their OWN table, completely separate from `users`. They have a
 * dedicated login (`/admin/login`) and their own cookie session, so the user
 * auth system and the admin auth system never share credentials or sessions.
 */
export const admins = createTable(
  "admin",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    name: d.varchar({ length: 255 }).notNull(),
    email: d.varchar({ length: 255 }).notNull().unique(),
    // Storage key, not a URL (see CLAUDE.md "Media storage").
    image: d.varchar({ length: 255 }),
    passwordHash: d.varchar({ length: 255 }).notNull(),
    role: d.varchar({ length: 50 }).notNull().default("admin"),
    // TOTP 2FA. Secret is AES-256-GCM encrypted (server/crypto.ts); enabled
    // only once `totpEnabledAt` is set (secret alone = setup still pending).
    totpSecret: d.varchar({ length: 255 }),
    totpEnabledAt: d.timestamp({ withTimezone: true }),
    createdAt: d
      .timestamp({ withTimezone: true })
      .$defaultFn(() => /* @__PURE__ */ new Date())
      .notNull(),
    updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
  }),
  (t) => [index("admin_email_idx").on(t.email)],
);

/**
 * Server-side admin sessions. The admin cookie is a signed JWT carrying the
 * session id — the signature keeps the proxy's optimistic check cheap, while
 * the row is the source of truth: delete it and the token is dead. Logout
 * deletes one row; password change/reset deletes all of an admin's rows.
 */
export const adminSessions = createTable(
  "admin_session",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    adminId: d
      .uuid()
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    expiresAt: d.timestamp({ withTimezone: true }).notNull(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [index("admin_session_admin_id_idx").on(t.adminId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
}));

export const accounts = createTable(
  "account",
  (d) => ({
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id),
    type: d.varchar({ length: 255 }).$type<AdapterAccountType>().notNull(),
    provider: d.varchar({ length: 255 }).notNull(),
    providerAccountId: d.varchar({ length: 255 }).notNull(),
    refresh_token: d.text(),
    access_token: d.text(),
    expires_at: d.integer(),
    token_type: d.varchar({ length: 255 }),
    scope: d.varchar({ length: 255 }),
    id_token: d.text(),
    session_state: d.varchar({ length: 255 }),
  }),
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("account_user_id_idx").on(t.userId),
  ],
);

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

/**
 * Server-side user sessions (the NextAuth adapter's sessions table, reused for
 * the same job `adminSessions` does): the user JWT carries a `sid` pointing at
 * a row here, and the row is the source of truth — delete it and the token is
 * dead. That's what makes password change/reset and "sign out other devices"
 * actually revoke JWT sessions. Tokens are random (not UUIDv7): session
 * secrets must not leak creation order.
 */
export const sessions = createTable(
  "session",
  (d) => ({
    sessionToken: d.varchar({ length: 255 }).primaryKey(),
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [index("t_user_id_idx").on(t.userId)],
);

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const verificationTokens = createTable(
  "verification_token",
  (d) => ({
    identifier: d.varchar({ length: 255 }).notNull(),
    token: d.varchar({ length: 255 }).notNull(),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/**
 * Messages from the public contact form. `userId` is set when the sender was
 * signed in and survives user deletion (set null) so history stays intact.
 * Status: new → read → resolved (admin triage).
 */
export const contactMessages = createTable(
  "contact_message",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: d.uuid().references(() => users.id, { onDelete: "set null" }),
    name: d.varchar({ length: 255 }).notNull(),
    email: d.varchar({ length: 255 }).notNull(),
    subject: d.varchar({ length: 255 }).notNull(),
    message: d.text().notNull(),
    status: d.varchar({ length: 20 }).notNull().default("new"),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
  }),
  (t) => [
    index("contact_status_idx").on(t.status),
    index("contact_user_id_idx").on(t.userId),
  ],
);

/**
 * Single-use password-reset tokens. We store only a HASH of the token (the raw
 * token goes in the emailed link), so a DB leak can't be used to reset
 * passwords. Rows are deleted on use and cascade when the user is removed.
 */
export const passwordResetTokens = createTable(
  "password_reset_token",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: d.varchar({ length: 255 }).notNull().unique(),
    expiresAt: d.timestamp({ withTimezone: true }).notNull(),
    createdAt: d
      .timestamp({ withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  }),
  (t) => [index("prt_user_id_idx").on(t.userId)],
);

/**
 * Runtime app settings (key → JSON-serialized value). Keys, types, defaults
 * and the secret flag live in the code registry (`validations/settings.ts`);
 * the DB only stores overrides. Secret values are AES-256-GCM encrypted —
 * a DB dump alone leaks nothing.
 */
export const appSettings = createTable("app_setting", (d) => ({
  key: d.varchar({ length: 100 }).primaryKey(),
  value: d.text().notNull(),
  updatedBy: d.uuid().references(() => admins.id, { onDelete: "set null" }),
  updatedAt: d
    .timestamp({ withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}));

/** Same single-use hashed-token scheme, for verifying a user's email address. */
export const emailVerificationTokens = createTable(
  "email_verification_token",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: d.varchar({ length: 255 }).notNull().unique(),
    expiresAt: d.timestamp({ withTimezone: true }).notNull(),
    createdAt: d
      .timestamp({ withTimezone: true })
      .$defaultFn(() => /* @__PURE__ */ new Date())
      .notNull(),
  }),
  (t) => [index("evt_user_id_idx").on(t.userId)],
);

/** Same single-use hashed-token scheme, for the separate admin auth system. */
export const adminPasswordResetTokens = createTable(
  "admin_password_reset_token",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    adminId: d
      .uuid()
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    tokenHash: d.varchar({ length: 255 }).notNull().unique(),
    expiresAt: d.timestamp({ withTimezone: true }).notNull(),
    createdAt: d
      .timestamp({ withTimezone: true })
      .$defaultFn(() => /* @__PURE__ */ new Date())
      .notNull(),
  }),
  (t) => [index("aprt_admin_id_idx").on(t.adminId)],
);

/**
 * Blog posts, authored by admins. `content` is HTML sanitized server-side at
 * write time; inline images are stored as `media://<key>` and mapped to URLs
 * on read, so switching storage drivers never breaks old posts.
 */
export const blogPosts = createTable(
  "blog_post",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    slug: d.varchar({ length: 200 }).notNull().unique(),
    title: d.varchar({ length: 200 }).notNull(),
    excerpt: d.varchar({ length: 300 }).notNull(),
    content: d.text().notNull(),
    coverImage: d.varchar({ length: 255 }),
    status: d.varchar({ length: 20 }).notNull().default("draft"),
    // Set on first publish and kept on re-publish, so the public date is stable.
    publishedAt: d.timestamp({ withTimezone: true }),
    readingMinutes: d.integer().notNull().default(1),
    authorId: d.uuid().references(() => admins.id, { onDelete: "set null" }),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
  }),
  (t) => [index("blog_post_status_published_idx").on(t.status, t.publishedAt)],
);

export const blogTags = createTable("blog_tag", (d) => ({
  id: d
    .uuid()
    .primaryKey()
    .$defaultFn(() => uuidv7()),
  name: d.varchar({ length: 50 }).notNull(),
  slug: d.varchar({ length: 60 }).notNull().unique(),
}));

export const blogPostTags = createTable(
  "blog_post_tag",
  (d) => ({
    postId: d
      .uuid()
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    tagId: d
      .uuid()
      .notNull()
      .references(() => blogTags.id, { onDelete: "cascade" }),
  }),
  (t) => [
    primaryKey({ columns: [t.postId, t.tagId] }),
    index("blog_post_tag_tag_id_idx").on(t.tagId),
  ],
);

/**
 * Append-only record of admin actions and security events. Deliberately no
 * foreign keys: entries must outlive the users/admins/posts they mention, so
 * ids are kept alongside label snapshots (email/title at the time).
 */
export const auditLogs = createTable(
  "audit_log",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    action: d.varchar({ length: 64 }).notNull(),
    actorType: d.varchar({ length: 16 }).notNull(),
    actorId: d.uuid(),
    actorLabel: d.varchar({ length: 255 }),
    targetType: d.varchar({ length: 32 }),
    targetId: d.varchar({ length: 100 }),
    targetLabel: d.varchar({ length: 255 }),
    metadata: d.jsonb().$type<Record<string, unknown>>(),
    ip: d.varchar({ length: 64 }),
    userAgent: d.varchar({ length: 512 }),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    index("audit_log_created_at_idx").on(t.createdAt),
    index("audit_log_actor_idx").on(t.actorId, t.createdAt),
    index("audit_log_target_idx").on(t.targetType, t.targetId, t.createdAt),
    index("audit_log_action_idx").on(t.action, t.createdAt),
  ],
);

/**
 * One row per admin send. `audience = 'all'` is stored once and read through
 * `notificationBroadcastReads` (no per-user fan-out); `selected` sends also
 * write personal `notifications` rows that cascade with this one.
 */
export const notificationBroadcasts = createTable(
  "notification_broadcast",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    title: d.varchar({ length: 120 }).notNull(),
    body: d.varchar({ length: 1000 }).notNull(),
    link: d.varchar({ length: 500 }),
    audience: d.varchar({ length: 16 }).notNull(),
    recipientCount: d.integer().notNull(),
    sentBy: d.uuid().references(() => admins.id, { onDelete: "set null" }),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    index("notification_broadcast_audience_idx").on(t.audience, t.createdAt),
  ],
);

/** Personal notifications: system events and "selected" admin sends. */
export const notifications = createTable(
  "notification",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: d.varchar({ length: 50 }).notNull(),
    title: d.varchar({ length: 120 }).notNull(),
    body: d.varchar({ length: 1000 }).notNull(),
    link: d.varchar({ length: 500 }),
    broadcastId: d
      .uuid()
      .references(() => notificationBroadcasts.id, { onDelete: "cascade" }),
    readAt: d.timestamp({ withTimezone: true }),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    // Matches the feed's keyset query: WHERE userId = ? AND id < cursor ORDER BY id DESC.
    index("notification_user_id_idx").on(t.userId, t.id),
    // Backs the polled unread count.
    index("notification_user_unread_idx")
      .on(t.userId)
      .where(sql`"readAt" is null`),
    index("notification_broadcast_id_idx").on(t.broadcastId),
  ],
);

/** Read receipts for `audience = 'all'` broadcasts — a row exists only once a user read it. */
export const notificationBroadcastReads = createTable(
  "notification_broadcast_read",
  (d) => ({
    broadcastId: d.uuid().notNull(),
    userId: d
      .uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    primaryKey({ columns: [t.broadcastId, t.userId] }),
    // Named explicitly: the generated name exceeds Postgres' 63-char limit, gets truncated, and makes every push re-create it.
    foreignKey({
      name: "notification_broadcast_read_broadcast_fk",
      columns: [t.broadcastId],
      foreignColumns: [notificationBroadcasts.id],
    }).onDelete("cascade"),
  ],
);

/**
 * In-house error tracking. One group per fingerprint (error type + normalized
 * message + top stack frame); `count`/`lastSeenAt` roll up every occurrence.
 * A resolved group reopens when it recurs; an ignored one stays ignored.
 */
export const errorGroups = createTable(
  "error_group",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    fingerprint: d.varchar({ length: 64 }).notNull().unique(),
    name: d.varchar({ length: 255 }).notNull(),
    message: d.text().notNull(),
    source: d.varchar({ length: 16 }).notNull(),
    lastPath: d.varchar({ length: 500 }),
    status: d.varchar({ length: 16 }).notNull().default("open"),
    count: d.integer().notNull().default(1),
    firstSeenAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    lastSeenAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    resolvedAt: d.timestamp({ withTimezone: true }),
    resolvedBy: d.uuid().references(() => admins.id, { onDelete: "set null" }),
  }),
  (t) => [index("error_group_status_idx").on(t.status, t.lastSeenAt)],
);

/** Individual occurrences (sampled per process; see `server/error-tracking.ts`). */
export const errorEvents = createTable(
  "error_event",
  (d) => ({
    id: d
      .uuid()
      .primaryKey()
      .$defaultFn(() => uuidv7()),
    groupId: d
      .uuid()
      .notNull()
      .references(() => errorGroups.id, { onDelete: "cascade" }),
    message: d.text().notNull(),
    stack: d.text(),
    digest: d.varchar({ length: 64 }),
    method: d.varchar({ length: 10 }),
    path: d.varchar({ length: 500 }),
    metadata: d.jsonb().$type<Record<string, unknown>>(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    index("error_event_group_idx").on(t.groupId, t.createdAt),
    index("error_event_created_at_idx").on(t.createdAt),
    index("error_event_digest_idx").on(t.digest),
  ],
);
