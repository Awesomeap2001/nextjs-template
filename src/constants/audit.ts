/**
 * Audit action registry — every value `audit()` may record. Typed, so a typo'd
 * action is a compile error; the admin filter UI reads labels/categories from
 * here. Add a new auditable event = add one entry.
 */

export const AUDIT_CATEGORIES = {
  auth: "Admin sign-in & sessions",
  admins: "Admins",
  users: "User management",
  account: "User account & security",
  content: "Content",
  settings: "Settings",
  system: "System",
} as const;

export type AuditCategory = keyof typeof AUDIT_CATEGORIES;

export const AUDIT_ACTIONS = {
  "admin.login": { label: "Admin signed in", category: "auth" },
  "admin.login_failed": { label: "Admin sign-in failed", category: "auth" },
  "admin.totp_failed": { label: "Admin 2FA code rejected", category: "auth" },
  "admin.logout": { label: "Admin signed out", category: "auth" },
  "admin.password_change": {
    label: "Admin changed password",
    category: "auth",
  },
  "admin.password_reset_request": {
    label: "Admin password reset requested",
    category: "auth",
  },
  "admin.password_reset": { label: "Admin reset password", category: "auth" },
  "admin.totp_enable": { label: "Admin enabled 2FA", category: "auth" },
  "admin.totp_disable": { label: "Admin disabled 2FA", category: "auth" },
  "admin.session_revoke": { label: "Admin session revoked", category: "auth" },
  "admin.sessions_revoke_others": {
    label: "Other admin sessions revoked",
    category: "auth",
  },

  "admin.bootstrap": { label: "First admin created", category: "admins" },
  "admin.create": { label: "Admin created", category: "admins" },
  "admin.update": { label: "Admin updated", category: "admins" },
  "admin.profile_update": {
    label: "Admin updated own profile",
    category: "admins",
  },
  "admin.delete": { label: "Admin deleted", category: "admins" },
  "admin.totp_reset": { label: "Admin 2FA reset", category: "admins" },

  "user.create": { label: "User created", category: "users" },
  "user.update": { label: "User updated", category: "users" },
  "user.delete": { label: "User deleted", category: "users" },
  "user.verify": { label: "User marked verified", category: "users" },
  "user.unverify": { label: "User marked unverified", category: "users" },
  "user.impersonate_start": {
    label: "Impersonation started",
    category: "users",
  },
  "user.impersonate_end": { label: "Impersonation ended", category: "users" },

  "user.signup": { label: "User signed up", category: "account" },
  "user.login": { label: "User signed in", category: "account" },
  "user.login_failed": { label: "User sign-in failed", category: "account" },
  "user.logout": { label: "User signed out", category: "account" },
  "user.profile_update": { label: "User updated profile", category: "account" },
  "user.password_change": {
    label: "User changed password",
    category: "account",
  },
  "user.password_reset_request": {
    label: "User password reset requested",
    category: "account",
  },
  "user.password_reset": { label: "User reset password", category: "account" },
  "user.email_verified": { label: "User verified email", category: "account" },
  "user.sessions_revoke_others": {
    label: "User signed out other devices",
    category: "account",
  },
  "user.account_delete": { label: "User deleted account", category: "account" },

  "post.create": { label: "Post created", category: "content" },
  "post.update": { label: "Post updated", category: "content" },
  "post.publish": { label: "Post published", category: "content" },
  "post.unpublish": { label: "Post unpublished", category: "content" },
  "post.delete": { label: "Post deleted", category: "content" },
  "message.status_change": {
    label: "Message status changed",
    category: "content",
  },
  "message.delete": { label: "Message deleted", category: "content" },
  "notification.send": { label: "Notification sent", category: "content" },
  "notification.delete": {
    label: "Notification deleted",
    category: "content",
  },

  "settings.update": { label: "Settings updated", category: "settings" },
  "settings.secret_clear": { label: "Secret removed", category: "settings" },

  "audit.purge": { label: "Audit log purged", category: "system" },
  "error.resolve": { label: "Error resolved", category: "system" },
  "error.ignore": { label: "Error ignored", category: "system" },
  "error.reopen": { label: "Error reopened", category: "system" },
  "error.delete": { label: "Error deleted", category: "system" },
  "user.export": { label: "Users exported", category: "users" },
  "audit.export": { label: "Audit log exported", category: "system" },
} as const satisfies Record<string, { label: string; category: AuditCategory }>;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export const AUDIT_ACTOR_TYPES = [
  "admin",
  "user",
  "anonymous",
  "system",
] as const;
export type AuditActorType = (typeof AUDIT_ACTOR_TYPES)[number];

export const AUDIT_TARGET_TYPES = [
  "admin",
  "user",
  "post",
  "message",
  "setting",
  "session",
  "notification",
  "error",
] as const;
export type AuditTargetType = (typeof AUDIT_TARGET_TYPES)[number];

export function auditActionsIn(category: AuditCategory): AuditAction[] {
  return (Object.keys(AUDIT_ACTIONS) as AuditAction[]).filter(
    (action) => AUDIT_ACTIONS[action].category === category,
  );
}

/** Display label for a stored action — tolerates actions removed from the registry since. */
export function auditActionLabel(action: string) {
  return action in AUDIT_ACTIONS
    ? AUDIT_ACTIONS[action as AuditAction].label
    : action;
}

/** Deep link to the audit log narrowed to one actor or one record. */
export function auditLogHref(
  scope:
    | { actorId: string }
    | { targetType: AuditTargetType; targetId: string },
  label?: string | null,
) {
  const params = new URLSearchParams(scope);
  if (label) params.set("label", label);
  return `/admin/audit-log?${params.toString()}`;
}
