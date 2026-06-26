import { type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

interface AdminHeaderProps {
  /** Page title shown as the `<h1>`. */
  title: string;
  /** When set, renders a back arrow linking here (left of the title). */
  backUrl?: string;
  /** Right-aligned slot for buttons, search inputs, etc. */
  actions?: ReactNode;
}

/**
 * Standard heading row for admin pages: optional back button, a title, and a
 * right-aligned actions slot. Plain (server-compatible) component — usable from
 * both server pages and client feature components.
 */
export function AdminHeader({ title, backUrl, actions }: AdminHeaderProps) {
  return (
    <div className="mb-4 flex flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {backUrl && (
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={backUrl}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft />
              <span className="sr-only">Back</span>
            </Link>
          </Button>
        )}
        <h1 className="text-xl font-bold tracking-tight lg:text-2xl">
          {title}
        </h1>
      </div>

      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
