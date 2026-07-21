"use server";

import { revalidatePath } from "next/cache";

import { logger } from "@/lib/logger";
import { requireAdmin } from "@/server/auth/admin";
import { clearSetting, updateSettings } from "@/services/settings";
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

  const parsed = updateSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (touchesSecret(parsed.data) && admin.role !== "superadmin") {
    return { error: "Only a superadmin can change secret settings" };
  }

  await updateSettings(parsed.data, admin.id);
  logger.info("Admin updated settings", {
    adminId: admin.id,
    keys: Object.keys(parsed.data),
  });

  revalidatePath("/admin/settings");
  return { success: "Settings saved" };
}

/** Remove a stored secret (falls back to "not set"). Superadmin only. */
export async function adminClearSecretSetting(
  key: SettingKey,
): Promise<SettingsActionState> {
  const admin = await requireAdmin();

  if (!isSettingKey(key) || !SETTINGS[key].secret) {
    return { error: "Unknown secret setting" };
  }
  if (admin.role !== "superadmin") {
    return { error: "Only a superadmin can remove secret settings" };
  }

  await clearSetting(key);
  logger.info("Admin cleared secret setting", { adminId: admin.id, key });

  revalidatePath("/admin/settings");
  return { success: `${SETTINGS[key].label} removed` };
}
