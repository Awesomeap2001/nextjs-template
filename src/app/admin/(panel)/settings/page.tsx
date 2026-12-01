import { type Metadata } from "next";

import { Separator } from "@/components/ui/separator";
import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { getSettingsForAdmin } from "@/services/settings";
import { SettingsForms } from "./settings-forms";

export const metadata: Metadata = {
  title: "Settings",
  description: "Runtime configuration for the app.",
};

export default async function SettingsPage() {
  const admin = await requirePermission("settings.view");
  const rows = await getSettingsForAdmin();

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Runtime configuration for the app. Changes take effect within ~30
          seconds — no deploy needed.
        </p>
      </div>
      <Separator className="my-6" />
      <SettingsForms
        rows={rows}
        canManage={can(admin, "settings.manage")}
        canManageSecrets={can(admin, "settings.secrets")}
      />
    </div>
  );
}
