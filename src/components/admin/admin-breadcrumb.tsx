"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ROUTES } from "@/constants";

/** Human labels for admin sub-routes. Fallback = capitalized segment. */
const LABELS: Record<string, string> = {
  admins: "Admins",
  "audit-log": "Audit log",
};

function labelFor(segment: string) {
  return LABELS[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1);
}

/**
 * Topbar breadcrumb derived from the current path. `/admin` → "Dashboard",
 * `/admin/<x>` → "Admin Panel / <X>".
 */
export function AdminBreadcrumb() {
  const pathname = usePathname();
  const sub = pathname.split("/").filter(Boolean).slice(1); // drop "admin"
  const pageLabel =
    sub.length === 0 ? "Dashboard" : labelFor(sub[sub.length - 1]!);

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink asChild>
            <Link href={ROUTES.admin}>Admin Panel</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="hidden md:block" />
        <BreadcrumbItem>
          <BreadcrumbPage>{pageLabel}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
