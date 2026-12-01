import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    AUTH_SECRET:
      process.env.NODE_ENV === "production"
        ? z.string().min(32, "AUTH_SECRET must be at least 32 characters")
        : z.string().optional(),
    // OAuth providers — all optional. A provider (and its sign-in button)
    // only exists when BOTH its id and secret are set.
    AUTH_GOOGLE_ID: z.string().optional(),
    AUTH_GOOGLE_SECRET: z.string().optional(),
    AUTH_GITHUB_ID: z.string().optional(),
    AUTH_GITHUB_SECRET: z.string().optional(),
    AUTH_DISCORD_ID: z.string().optional(),
    AUTH_DISCORD_SECRET: z.string().optional(),
    // Lets Auth.js trust the Host / X-Forwarded-Host header. Required for
    // `next start` outside Vercel; only safe behind a proxy that sets it.
    AUTH_TRUST_HOST: z.enum(["true", "false"]).optional(),
    DATABASE_URL: z.string().url(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    // Encrypts secret app settings at rest. Falls back to AUTH_SECRET when
    // unset — set it explicitly so rotating AUTH_SECRET doesn't brick them.
    SETTINGS_ENCRYPTION_KEY: z.string().min(32).optional(),
    // Bearer secret for /api/cron/*. Unset = cron endpoints disabled.
    CRON_SECRET: z.string().min(32).optional(),
    // Email (SMTP) — optional. When unset, the email service no-ops so local
    // dev and sign-up keep working without an SMTP server.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASSWORD: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    // Media storage. "local" writes to STORAGE_LOCAL_DIR (served via
    // /api/files/*); "s3" needs the S3_* vars (checked at driver init so a
    // local-only setup never has to define them).
    STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
    STORAGE_LOCAL_DIR: z.string().default("uploads"),
    // WebP quality every uploaded image is re-encoded at (1–100).
    STORAGE_IMAGE_QUALITY: z.coerce.number().int().min(1).max(100).default(80),
    // Longest-edge cap in px — quality alone can't shrink a 6000px photo.
    STORAGE_IMAGE_MAX_DIMENSION: z.coerce
      .number()
      .int()
      .positive()
      .default(1920),
    STORAGE_MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
    S3_BUCKET: z.string().optional(),
    S3_REGION: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    // Custom endpoint for S3-compatible stores (Cloudflare R2, MinIO, Spaces).
    S3_ENDPOINT: z.string().url().optional(),
    // Public base URL objects are served from (CDN / custom domain). Falls
    // back to the standard S3 (or endpoint) URL.
    S3_PUBLIC_URL: z.string().url().optional(),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // Public base URL — used for metadataBase and absolute links in emails.
    // Required in production so reset links never point at localhost.
    NEXT_PUBLIC_APP_URL:
      process.env.NODE_ENV === "production"
        ? z.string().url()
        : z.string().url().default("http://localhost:3000"),
    // IANA timezone all dates are displayed in (server + client), e.g.
    // "Asia/Kolkata". Display-only — storage stays UTC (timestamptz).
    NEXT_PUBLIC_APP_TIMEZONE: z
      .string()
      .refine(
        (tz) => {
          try {
            new Intl.DateTimeFormat("en", { timeZone: tz });
            return true;
          } catch {
            return false;
          }
        },
        { message: "must be a valid IANA timezone (e.g. Asia/Kolkata)" },
      )
      .default("UTC"),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
    AUTH_SECRET: process.env.AUTH_SECRET,
    AUTH_GOOGLE_ID: process.env.AUTH_GOOGLE_ID,
    AUTH_GOOGLE_SECRET: process.env.AUTH_GOOGLE_SECRET,
    AUTH_GITHUB_ID: process.env.AUTH_GITHUB_ID,
    AUTH_GITHUB_SECRET: process.env.AUTH_GITHUB_SECRET,
    AUTH_DISCORD_ID: process.env.AUTH_DISCORD_ID,
    AUTH_DISCORD_SECRET: process.env.AUTH_DISCORD_SECRET,
    AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST,
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    SETTINGS_ENCRYPTION_KEY: process.env.SETTINGS_ENCRYPTION_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASSWORD: process.env.SMTP_PASSWORD,
    SMTP_FROM: process.env.SMTP_FROM,
    STORAGE_DRIVER: process.env.STORAGE_DRIVER,
    STORAGE_LOCAL_DIR: process.env.STORAGE_LOCAL_DIR,
    STORAGE_IMAGE_QUALITY: process.env.STORAGE_IMAGE_QUALITY,
    STORAGE_IMAGE_MAX_DIMENSION: process.env.STORAGE_IMAGE_MAX_DIMENSION,
    STORAGE_MAX_FILE_SIZE_MB: process.env.STORAGE_MAX_FILE_SIZE_MB,
    S3_BUCKET: process.env.S3_BUCKET,
    S3_REGION: process.env.S3_REGION,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    S3_PUBLIC_URL: process.env.S3_PUBLIC_URL,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
