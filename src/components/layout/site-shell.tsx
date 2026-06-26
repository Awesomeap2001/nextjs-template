import { type ReactNode } from "react";

import { Footer } from "./footer";
import { Header } from "./header";

/**
 * Public site chrome: sticky header + footer with a flex-grow main. Shared by
 * the `(public)` and `(protected)` layouts so they stay visually identical.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
