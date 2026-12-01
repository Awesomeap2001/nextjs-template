import { z } from "zod";

/**
 * App settings registry — the single source of truth for every runtime
 * setting. The DB stores only values (keyed by `key`); code owns the keys,
 * types, defaults and admin-UI metadata. Unknown keys can never enter the DB,
 * and a typo'd key is a compile error.
 */

export const SETTING_CATEGORIES = [
  {
    id: "general",
    label: "General",
    description: "Site-wide behavior and public-facing content.",
  },
  {
    id: "security",
    label: "Security",
    description: "Auditing and data retention.",
  },
  {
    id: "integrations",
    label: "Integrations",
    description: "Third-party services and API credentials.",
  },
] as const;

export type SettingCategoryId = (typeof SETTING_CATEGORIES)[number]["id"];

type SettingInput = "text" | "textarea" | "number" | "switch" | "password";

interface SettingDefShape {
  label: string;
  description: string;
  category: SettingCategoryId;
  input: SettingInput;
  /** Secret values are encrypted at rest and never sent back to the client. */
  secret: boolean;
  schema: z.ZodType;
  default: unknown;
}

/** Identity helper that ties `default`'s type to the entry's own schema. */
function defineSetting<S extends z.ZodType, D extends z.infer<S> | null>(def: {
  label: string;
  description: string;
  category: SettingCategoryId;
  input: SettingInput;
  secret?: boolean;
  schema: S;
  default: D;
}) {
  return { secret: false, ...def };
}

export const SETTINGS = {
  maintenanceMode: defineSetting({
    label: "Maintenance mode",
    description: "Show a maintenance notice to visitors on the public site.",
    category: "general",
    input: "switch",
    schema: z.boolean(),
    default: false,
  }),
  siteAnnouncement: defineSetting({
    label: "Site announcement",
    description: "One-line banner shown on the public site. Blank hides it.",
    category: "general",
    input: "text",
    schema: z.string().trim().max(120, "Keep it under 120 characters"),
    default: "",
  }),
  auditLogRetentionDays: defineSetting({
    label: "Audit log retention (days)",
    description:
      "Entries older than this can be purged from the audit log. 0 keeps them forever.",
    category: "security",
    input: "number",
    schema: z
      .number({ invalid_type_error: "Enter a number of days" })
      .int("Whole days only")
      .min(0, "Can't be negative")
      .max(3650, "At most 10 years"),
    default: 365,
  }),
  notificationRetentionDays: defineSetting({
    label: "Notification retention (days)",
    description:
      "The cleanup job deletes personal notifications older than this. 0 keeps them forever.",
    category: "security",
    input: "number",
    schema: z
      .number({ invalid_type_error: "Enter a number of days" })
      .int("Whole days only")
      .min(0, "Can't be negative")
      .max(3650, "At most 10 years"),
    default: 180,
  }),
  errorLogRetentionDays: defineSetting({
    label: "Error log retention (days)",
    description:
      "The cleanup job deletes error events, and groups not seen since, older than this. 0 keeps them forever.",
    category: "security",
    input: "number",
    schema: z
      .number({ invalid_type_error: "Enter a number of days" })
      .int("Whole days only")
      .min(0, "Can't be negative")
      .max(3650, "At most 10 years"),
    default: 30,
  }),
  googleAnalyticsId: defineSetting({
    label: "Google Analytics ID",
    description: "Measurement ID (G-XXXXXXX). Blank disables analytics.",
    category: "integrations",
    input: "text",
    schema: z
      .string()
      .trim()
      .max(30)
      .regex(/^$|^G-[A-Z0-9]+$/i, "Must look like G-XXXXXXXXXX"),
    default: "",
  }),
  openaiApiKey: defineSetting({
    label: "OpenAI API key",
    description: "Used for AI features. Stored encrypted; superadmin only.",
    category: "integrations",
    input: "password",
    secret: true,
    schema: z
      .string()
      .trim()
      .min(20, "That doesn't look like a valid key")
      .max(255),
    default: null,
  }),
  googleMapsKey: defineSetting({
    label: "Google Maps API key",
    description:
      "Used for Google Maps features. Stored encrypted; superadmin only.",
    category: "integrations",
    input: "password",
    secret: true,
    schema: z
      .string()
      .trim()
      .min(20, "That doesn't look like a valid key")
      .max(255),
    default: null,
  }),
} satisfies Record<string, SettingDefShape>;

export type SettingKey = keyof typeof SETTINGS;

/** Runtime value type of one setting, incl. its default's type (e.g. `null`). */
export type SettingValue<K extends SettingKey> =
  | z.infer<(typeof SETTINGS)[K]["schema"]>
  | (typeof SETTINGS)[K]["default"];

export const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];

export function isSettingKey(key: string): key is SettingKey {
  return key in SETTINGS;
}

/**
 * Action input: a partial map of key → new value. Secrets additionally accept
 * `""` meaning "keep the stored value" (the client never sees the real one).
 */
export type UpdateSettingsInput = {
  [K in SettingKey]?: z.infer<(typeof SETTINGS)[K]["schema"]> | "";
};

export const updateSettingsSchema = z
  .object(
    Object.fromEntries(
      SETTING_KEYS.map((key) => {
        const def = SETTINGS[key];
        const value = def.secret
          ? z.union([z.literal(""), def.schema])
          : def.schema;
        return [key, value.optional()];
      }),
    ),
  )
  .strict() as unknown as z.ZodType<UpdateSettingsInput>;

/** Per-category form schema for the admin settings page. */
export function settingsCategoryFormSchema(category: SettingCategoryId) {
  return z.object(
    Object.fromEntries(
      SETTING_KEYS.filter((key) => SETTINGS[key].category === category).map(
        (key) => {
          const def = SETTINGS[key];
          return [
            key,
            def.secret ? z.union([z.literal(""), def.schema]) : def.schema,
          ];
        },
      ),
    ),
  );
}
