import { env } from "@/lib/env";

/** Product name — used in `<title>` templates and Open Graph metadata. */
export const APP_NAME = "Icube Template";

/** Default meta description for pages that don't set their own. */
export const APP_DESCRIPTION =
  "Next.js + NextAuth + Drizzle starter with email/password auth and a fully separate admin panel.";

/** Short mark for the square logo tiles — first letters of APP_NAME's words. */
export const APP_INITIALS = APP_NAME.split(/\s+/)
  .map((word) => word[0])
  .slice(0, 2)
  .join("")
  .toUpperCase();

/** Public base URL — set NEXT_PUBLIC_APP_URL per deploy; localhost in dev. */
export const APP_URL = env.NEXT_PUBLIC_APP_URL;

/** Cookie name that stores the signed admin session JWT. */
export const ADMIN_COOKIE = "admin_session";

/** Admin session lifetime, in seconds (7 days). */
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/** User session lifetime, in seconds (30 days) — JWT and DB row expire together. */
export const USER_SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/**
 * API access-token lifetime, in seconds (15 min). Bearer tokens for
 * non-browser clients are verified by signature only (no DB), so this is
 * also the maximum revocation lag for the token API.
 */
export const API_ACCESS_TOKEN_MAX_AGE = 60 * 15;

/** Cookie holding the short-lived "password ok, awaiting TOTP code" token. */
export const ADMIN_2FA_COOKIE = "admin_2fa_pending";

/** How long an admin has to enter their TOTP code after the password step. */
export const ADMIN_2FA_PENDING_MAX_AGE = 60 * 5;

/**
 * Impersonated user-session lifetime, in seconds (30 min). Kept short on
 * purpose: JWT sessions can't be revoked server-side, so expiry is the only
 * kill switch.
 */
export const IMPERSONATION_MAX_AGE = 60 * 30;

/** Image mime types uploads accept — shared by client pickers + API routes. */
export const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];

/** App route paths, centralized so links/redirects never drift. */
export const ROUTES = {
  home: "/",
  signIn: "/signin",
  signUp: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  verifyEmail: "/verify-email",
  profile: "/profile",
  admin: "/admin",
  adminUsers: "/admin/users",
  adminBlog: "/admin/blog",
  adminAuditLog: "/admin/audit-log",
  adminErrors: "/admin/errors",
  adminNotifications: "/admin/notifications",
  notifications: "/notifications",
  adminLogin: "/admin/login",
  adminForgotPassword: "/admin/forgot-password",
  adminResetPassword: "/admin/reset-password",
  about: "/about",
  contact: "/contact",
  blog: "/blog",
  privacyPolicy: "/privacy-policy",
  terms: "/terms",
  cookiePolicy: "/cookie-policy",
} as const;

/** Row cap for admin CSV exports; the response flags truncation. */
export const CSV_EXPORT_MAX_ROWS = 50_000;

/** Shown on legal pages; bump when the copy changes. */
export const LEGAL_LAST_UPDATED = "17 July 2026";

/** Contact address referenced in legal copy. */
export const SUPPORT_EMAIL = "support@example.com";

/** Public blog grid page size — divisible by 2, 3 and 4 so grid rows stay full. */
export const BLOG_PAGE_SIZE = 12;
