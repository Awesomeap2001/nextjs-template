import { type Metadata } from "next";

import { APP_NAME } from "@/constants";
import { adminRoleLabel, permissionsForRole } from "@/constants/rbac";
import { AdminBreadcrumb } from "@/components/admin/admin-breadcrumb";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminUserMenu } from "@/components/admin/admin-user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { env } from "@/lib/env";
import { requireAdmin } from "@/server/auth/admin";
import { getMediaUrl } from "@/server/storage";
import { getAdminByEmail } from "@/services/admin";

export const metadata: Metadata = {
  // Admin pages set just their page name (e.g. "Dashboard"); this template
  // wraps it. Overrides the root template for everything under `(panel)`.
  title: {
    default: "Admin",
    template: `%s · Admin | ${APP_NAME}`,
  },
  // Keep the whole admin area out of search engines.
  robots: { index: false, follow: false },
};

export default async function AdminPanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();
  const admin = await getAdminByEmail(session.email);

  return (
    <SidebarProvider>
      <AdminSidebar permissions={permissionsForRole(session.role)} />
      <SidebarInset className="min-w-0">
        <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-auto"
            />
            <AdminBreadcrumb />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AdminUserMenu
              name={admin?.name}
              email={session.email}
              role={adminRoleLabel(session.role)}
              totpEnabled={!!admin?.totpEnabledAt}
              imageUrl={getMediaUrl(admin?.image)}
              maxImageSizeMb={env.STORAGE_MAX_FILE_SIZE_MB}
            />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
