/**
 * App-wide constants. Keep this module dependency-light (no DB imports) so it
 * stays safe to import from anywhere — `proxy.ts`, server, and the client.
 */

/** Product name — used in `<title>` templates and Open Graph metadata. */
export const APP_NAME = "T3 Template";

/** Default meta description for pages that don't set their own. */
export const APP_DESCRIPTION =
  "Next.js + NextAuth + Drizzle starter with email/password auth and a fully separate admin panel.";

/**
 * Public base URL, used as `metadataBase` so relative OG/icon URLs resolve.
 * Override per environment (e.g. your deployed domain) when you ship.
 */
export const APP_URL = "http://localhost:3000";

/** Cookie name that stores the signed admin session JWT. */
export const ADMIN_COOKIE = "admin_session";

/** Admin session lifetime, in seconds (7 days). */
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/** Default role assigned to a newly created admin. */
export const DEFAULT_ADMIN_ROLE = "admin";

/** App route paths, centralized so links/redirects never drift. */
export const ROUTES = {
  home: "/",
  signIn: "/signin",
  signUp: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  profile: "/profile",
  admin: "/admin",
  adminLogin: "/admin/login",
} as const;
