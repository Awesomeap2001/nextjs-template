import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants";

export const metadata = {
  title: "Not found",
  description: "This admin page doesn’t exist.",
};

/**
 * Admin 404. Rendered inside the `(panel)` layout, so it keeps the sidebar +
 * topbar shell. Triggered by `notFound()` anywhere in the panel and by the
 * `[...slug]` catch-all for unknown `/admin/*` URLs.
 */
export default function AdminNotFound() {
  return (
    <div className="flex flex-1 items-center justify-center py-24">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <p className="text-7xl font-extrabold tracking-tight">404</p>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Page not found</h1>
          <p className="text-muted-foreground">
            This admin page doesn&apos;t exist. Check the URL or head back to
            the dashboard.
          </p>
        </div>
        <Button asChild>
          <Link href={ROUTES.admin}>
            <ArrowLeftIcon />
            Back to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
