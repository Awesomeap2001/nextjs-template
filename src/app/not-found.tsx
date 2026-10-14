import { type Metadata } from "next";

import { SiteShell } from "@/components/layout/site-shell";
import { NotFoundContent } from "@/components/not-found-content";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you’re looking for doesn’t exist.",
};

// Unmatched URLs render here, outside every route group — so this one brings the shell.
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundContent />
    </SiteShell>
  );
}
