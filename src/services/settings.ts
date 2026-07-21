import { eq, sql } from "drizzle-orm";

import { logger } from "@/lib/logger";
import { decryptSecret, encryptSecret } from "@/server/crypto";
import { db } from "@/server/db";
import { appSettings } from "@/server/db/schema";
import {
  SETTING_KEYS,
  SETTINGS,
  isSettingKey,
  type SettingKey,
  type SettingValue,
  type UpdateSettingsInput,
} from "@/validations/settings";

/**
 * Settings service — the only way code reads/writes runtime settings.
 * Reads go through a short in-memory cache (per instance, like `rate-limit`;
 * swap for Redis when multi-instance) so hot paths never hit the DB per
 * request. Writes bust the cache; other instances catch up within the TTL.
 */

const CACHE_TTL_MS = 30_000;

let cache: { values: Map<SettingKey, unknown>; expiresAt: number } | null =
  null;

function parseStored(key: SettingKey, raw: string): unknown {
  const def = SETTINGS[key];

  const json = def.secret ? decryptSecret(raw) : raw;
  if (json === null) {
    logger.warn("Failed to decrypt setting, using default", { key });
    return def.default;
  }

  try {
    const parsed = def.schema.safeParse(JSON.parse(json));
    if (parsed.success) return parsed.data;
    logger.warn("Stored setting failed validation, using default", { key });
  } catch {
    logger.warn("Stored setting is not valid JSON, using default", { key });
  }
  return def.default;
}

async function loadSettings(): Promise<Map<SettingKey, unknown>> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.values;

  const rows = await db
    .select({ key: appSettings.key, value: appSettings.value })
    .from(appSettings);

  const values = new Map<SettingKey, unknown>();
  for (const row of rows) {
    if (isSettingKey(row.key))
      values.set(row.key, parseStored(row.key, row.value));
  }

  cache = { values, expiresAt: now + CACHE_TTL_MS };
  return values;
}

export function invalidateSettingsCache() {
  cache = null;
}

/** Typed read with registry default as fallback. */
export async function getSetting<K extends SettingKey>(
  key: K,
): Promise<SettingValue<K>> {
  const values = await loadSettings();
  return (
    values.has(key) ? values.get(key) : SETTINGS[key].default
  ) as SettingValue<K>;
}

export interface AdminSettingRow {
  key: SettingKey;
  /** Effective value for the form; always null for secrets (never leaves the server). */
  value: unknown;
  isSet: boolean;
  updatedAt: Date | null;
}

/** Rows for the admin settings page — secret values are withheld, only `isSet`. */
export async function getSettingsForAdmin(): Promise<AdminSettingRow[]> {
  const [values, meta] = await Promise.all([
    loadSettings(),
    db
      .select({ key: appSettings.key, updatedAt: appSettings.updatedAt })
      .from(appSettings),
  ]);
  const updatedAtByKey = new Map(meta.map((m) => [m.key, m.updatedAt]));

  return SETTING_KEYS.map((key) => {
    const def = SETTINGS[key];
    const isSet = values.has(key);
    return {
      key,
      value: def.secret ? null : isSet ? values.get(key) : def.default,
      isSet,
      updatedAt: updatedAtByKey.get(key) ?? null,
    };
  });
}

/**
 * Upsert the given settings (already registry-validated by the action).
 * Secrets with value `""` mean "keep the stored one" and are skipped.
 */
export async function updateSettings(
  input: UpdateSettingsInput,
  adminId: string,
) {
  const writes = SETTING_KEYS.flatMap((key) => {
    const value = input[key];
    if (value === undefined) return [];
    if (SETTINGS[key].secret && value === "") return [];

    const json = JSON.stringify(value);
    return [
      {
        key,
        value: SETTINGS[key].secret ? encryptSecret(json) : json,
        updatedBy: adminId,
      },
    ];
  });
  if (!writes.length) return;

  await db
    .insert(appSettings)
    .values(writes)
    .onConflictDoUpdate({
      target: appSettings.key,
      set: {
        value: sql`excluded.value`,
        updatedBy: sql`excluded."updatedBy"`,
        updatedAt: new Date(),
      },
    });

  invalidateSettingsCache();
}

/** Remove a stored value so the registry default applies again. */
export async function clearSetting(key: SettingKey) {
  await db.delete(appSettings).where(eq(appSettings.key, key));
  invalidateSettingsCache();
}
