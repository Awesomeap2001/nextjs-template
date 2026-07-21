import { type ReactNode } from "react";

import { ImpersonationFrame } from "@/components/impersonation-frame";
import { getSetting } from "@/services/settings";
import { AnnouncementBanner } from "./announcement-banner";
import { Footer } from "./footer";
import { Header } from "./header";
import { MaintenanceNotice } from "./maintenance-notice";

/**
 * Site chrome: sticky header + footer with a flex-grow main. Mounted once by
 * the `(public)` layout; `(protected)` nests inside it and only gates.
 * The min-height var lets `ImpersonationFrame` shrink the shell to its inset
 * box instead of the viewport.
 *
 * Also applies runtime settings: `siteAnnouncement` renders a banner and
 * `maintenanceMode` replaces page content site-wide (the admin panel lives
 * outside this shell, so admins can always reach `/admin` to turn it off).
 */
export async function SiteShell({ children }: { children: ReactNode }) {
  const [maintenanceMode, announcement] = await Promise.all([
    getSetting("maintenanceMode"),
    getSetting("siteAnnouncement"),
  ]);

  return (
    <ImpersonationFrame>
      <div className="flex min-h-(--shell-min-h,100dvh) flex-col">
        <Header />
        {announcement && <AnnouncementBanner text={announcement} />}
        <main className="flex-1">
          {maintenanceMode ? <MaintenanceNotice /> : children}
        </main>
        <Footer />
      </div>
    </ImpersonationFrame>
  );
}
