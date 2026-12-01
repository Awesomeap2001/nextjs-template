"use server";

import { revalidatePath } from "next/cache";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { logger } from "@/lib/logger";
import { adminActor, audit } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import { clearSetting, getSetting, updateSettings } from "@/services/settings";
import {
  SETTINGS,
  isSettingKey,
  updateSettingsSchema,
  type SettingKey,
  type UpdateSettingsInput,
} from "@/validations/settings";

export interface SettingsActionState {
  error?: string;
  success?: string;
}

const REDACTED = "[changed]";

/** Per-key `{ from, to }` for values that differ; secrets never leave as values. */
async function settingChanges(input: UpdateSettingsInput) {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!isSettingKey(key) || value === undefined) continue;
    if (SETTINGS[key].secret) {
      if (value !== "") changes[key] = { from: REDACTED, to: REDACTED };
      continue;
    }
    const current: unknown = await getSetting(key);
    if (JSON.stringify(current) !== JSON.stringify(value)) {
      changes[key] = { from: current, to: value };
    }
  }
  return changes;
}

function touchesSecret(input: UpdateSettingsInput): boolean {
  return Object.entries(input).some(
    ([key, value]) =>
      isSettingKey(key) &&
      SETTINGS[key].secret &&
      value !== undefined &&
      value !== "",
  );
}

export async function adminUpdateSettings(
  input: UpdateSettingsInput,
): Promise<SettingsActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "settings.manage")) return { error: PERMISSION_DENIED };

  const parsed = updateSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (touchesSecret(parsed.data) && !can(admin, "settings.secrets")) {
    return { error: "You don't have permission to change secret settings" };
  }

  const changes = await settingChanges(parsed.data);
  await updateSettings(parsed.data, admin.id);
  logger.info("Admin updated settings", {
    adminId: admin.id,
    keys: Object.keys(parsed.data),
  });
  // The form submits a whole category; only keys that actually changed are recorded.
  if (Object.keys(changes).length) {
    await audit({
      action: "settings.update",
      actor: adminActor(admin),
      target: {
        type: "setting",
        id: Object.keys(changes).join(",").slice(0, 100),
        label: Object.keys(changes)
          .map((key) => SETTINGS[key as SettingKey].label)
          .join(", "),
      },
      metadata: { changes },
    });
  }

  revalidatePath("/admin/settings");
  return { success: "Settings saved" };
}

/** Remove a stored secret (falls back to "not set"). Needs `settings.secrets`. */
export async function adminClearSecretSetting(
  key: SettingKey,
): Promise<SettingsActionState> {
  const admin = await requireAdmin();

  if (!isSettingKey(key) || !SETTINGS[key].secret) {
    return { error: "Unknown secret setting" };
  }
  if (!can(admin, "settings.secrets")) return { error: PERMISSION_DENIED };

  await clearSetting(key);
  logger.info("Admin cleared secret setting", { adminId: admin.id, key });
  await audit({
    action: "settings.secret_clear",
    actor: adminActor(admin),
    target: { type: "setting", id: key, label: SETTINGS[key].label },
  });

  revalidatePath("/admin/settings");
  return { success: `${SETTINGS[key].label} removed` };
}
