import { type ReactNode } from "react";

import { ImpersonationFrame } from "@/components/impersonation-frame";
import { Footer } from "./footer";
import { Header } from "./header";

/**
 * Public site chrome: sticky header + footer with a flex-grow main. Shared by
 * the `(public)` and `(protected)` layouts so they stay visually identical.
 * The min-height var lets `ImpersonationFrame` shrink the shell to its inset
 * box instead of the viewport.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <ImpersonationFrame>
      <div className="flex min-h-(--shell-min-h,100dvh) flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </ImpersonationFrame>
  );
}
