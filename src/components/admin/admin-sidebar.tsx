"use client";

import {
  BellIcon,
  BugIcon,
  ChevronRightIcon,
  InboxIcon,
  LayoutDashboardIcon,
  NewspaperIcon,
  ScrollTextIcon,
  Settings2Icon,
  ShieldIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type * as React from "react";

import { ROUTES } from "@/constants";
import { type AdminPermission } from "@/constants/rbac";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "@/components/ui/sidebar";

type IconType = React.ComponentType<{ className?: string }>;

type AdminNavSubItem = {
  label: string;
  href: string;
  permission?: AdminPermission;
};

/**
 * A nav entry is either a **flat link** (has `href`, no `items`) or a
 * **collapsible group** (has `items`, no `href`). The renderer branches on
 * whether `items` is present, so both styles work from one config.
 */
type AdminNavItem = {
  label: string;
  icon: IconType;
  permission?: AdminPermission;
} & (
  | { href: string; items?: never }
  | { items: AdminNavSubItem[]; href?: never }
);

const navItems: AdminNavItem[] = [
  { label: "Dashboard", icon: LayoutDashboardIcon, href: ROUTES.admin },
  {
    label: "Users",
    icon: UsersIcon,
    href: "/admin/users",
    permission: "users.view",
  },
  {
    label: "Admins",
    icon: ShieldIcon,
    href: "/admin/admins",
    permission: "admins.view",
  },
  {
    label: "Blog",
    icon: NewspaperIcon,
    href: ROUTES.adminBlog,
    permission: "blog.view",
  },
  {
    label: "Contact Messages",
    icon: InboxIcon,
    href: "/admin/messages",
    permission: "messages.view",
  },
  {
    label: "Notifications",
    icon: BellIcon,
    href: ROUTES.adminNotifications,
    permission: "notifications.view",
  },
  {
    label: "Settings",
    icon: Settings2Icon,
    href: "/admin/settings",
    permission: "settings.view",
  },
  {
    label: "Audit log",
    icon: ScrollTextIcon,
    href: ROUTES.adminAuditLog,
    permission: "audit.view",
  },
  {
    label: "Errors",
    icon: BugIcon,
    href: ROUTES.adminErrors,
    permission: "errors.view",
  },
  // Collapsible (dropdown) example — give an item `items` instead of `href`:
  // {
  //   label: "Settings",
  //   icon: Settings2Icon,
  //   items: [
  //     { label: "General", href: "/admin/settings" },
  //     { label: "Security", href: "/admin/settings/security" },
  //   ],
  // },
];

/** Returns a matcher for active state; `/admin` matches exactly, others by prefix. */
function useIsActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === ROUTES.admin
      ? pathname === ROUTES.admin
      : pathname === href || pathname.startsWith(`${href}/`);
}

// Hiding links is UX only — pages, actions and API routes enforce permissions.
function visibleNavItems(permissions: readonly AdminPermission[]) {
  const allowed = (p?: AdminPermission) => !p || permissions.includes(p);
  return navItems.flatMap((item): AdminNavItem[] => {
    if (!allowed(item.permission)) return [];
    if (!item.items) return [item];
    const items = item.items.filter((sub) => allowed(sub.permission));
    return items.length ? [{ ...item, items }] : [];
  });
}

export function AdminSidebar({
  permissions,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  permissions: readonly AdminPermission[];
}) {
  const isActive = useIsActive();
  const items = visibleNavItems(permissions);

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href={ROUTES.admin}>
                <span className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <ShieldIcon className="size-4" />
                </span>
                <span className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Admin Panel</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) =>
                item.items ? (
                  <CollapsibleNavItem
                    key={item.label}
                    item={item}
                    isActive={isActive}
                  />
                ) : (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive(item.href)}
                      tooltip={item.label}
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

function CollapsibleNavItem({
  item,
  isActive,
}: {
  item: Extract<AdminNavItem, { items: AdminNavSubItem[] }>;
  isActive: (href: string) => boolean;
}) {
  // Open by default when one of its sub-routes is the current page.
  const open = item.items.some((sub) => isActive(sub.href));

  return (
    <Collapsible asChild defaultOpen={open} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.label} isActive={open}>
            <item.icon />
            <span>{item.label}</span>
            <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.items.map((sub) => (
              <SidebarMenuSubItem key={sub.href}>
                <SidebarMenuSubButton asChild isActive={isActive(sub.href)}>
                  <Link href={sub.href}>
                    <span>{sub.label}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
