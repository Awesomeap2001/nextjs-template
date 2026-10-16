import { APP_NAME, ROUTES } from "@/constants";

/**
 * Notification registry. System types carry their copy here so call sites
 * only name the event (`notify(userId, "security.password_changed")`);
 * `announcement` is admin-written. The UI picks an icon per category.
 */

export const NOTIFICATION_CATEGORIES = [
  "security",
  "account",
  "announcement",
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

interface SystemNotificationDef {
  category: Exclude<NotificationCategory, "announcement">;
  title: string;
  body: string;
  /** Must be a page a signed-in user can open — auth pages (forgot-password, sign-in) redirect them home. */
  link: string;
}

export const SYSTEM_NOTIFICATIONS = {
  "account.welcome": {
    category: "account",
    title: `Welcome to ${APP_NAME}`,
    body: "Your account is ready. Complete your profile to get started.",
    link: ROUTES.profile,
  },
  "account.email_verified": {
    category: "account",
    title: "Email verified",
    body: "Thanks for confirming your email address.",
    link: ROUTES.profile,
  },
  "account.updated_by_admin": {
    category: "account",
    title: "Your account details were updated",
    body: "An administrator updated your account details. Contact support if you have questions.",
    link: ROUTES.profile,
  },
  "security.password_changed": {
    category: "security",
    title: "Your password was changed",
    body: "Your other devices were signed out. If this wasn't you, change your password from your profile now.",
    link: ROUTES.profile,
  },
  "security.password_reset": {
    category: "security",
    title: "Your password was reset",
    body: "Your password was reset with an email link and all devices were signed out.",
    link: ROUTES.profile,
  },
  "security.sessions_revoked": {
    category: "security",
    title: "Signed out of other devices",
    body: "You signed out of every other device. This one stays signed in.",
    link: ROUTES.profile,
  },
  "security.admin_password_set": {
    category: "security",
    title: "An administrator set a new password",
    body: "An administrator set a new password for your account and signed out your devices.",
    link: ROUTES.profile,
  },
} as const satisfies Record<string, SystemNotificationDef>;

export type SystemNotificationType = keyof typeof SYSTEM_NOTIFICATIONS;
export type NotificationType = SystemNotificationType | "announcement";

/**
 * Where a notification leads. System types resolve from the registry at read
 * time (rows keep a snapshot, but routes can change); announcements use the
 * link the admin stored, if any.
 */
export function notificationLink(type: string, stored: string | null) {
  return type in SYSTEM_NOTIFICATIONS
    ? SYSTEM_NOTIFICATIONS[type as SystemNotificationType].link
    : stored;
}

export function notificationCategory(type: string): NotificationCategory {
  return type in SYSTEM_NOTIFICATIONS
    ? SYSTEM_NOTIFICATIONS[type as SystemNotificationType].category
    : "announcement";
}

/** Internal paths only — `//host` is protocol-relative and would leave the site. */
export const INTERNAL_LINK_PATTERN = /^\/(?!\/)\S*$/;

export const isInternalLink = (link: string | null | undefined) =>
  !!link && INTERNAL_LINK_PATTERN.test(link);
