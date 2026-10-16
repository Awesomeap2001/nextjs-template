"use client";

import * as React from "react";
import Link from "next/link";
import { BellIcon, CheckCheckIcon } from "lucide-react";

import { ROUTES } from "@/constants";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";

import { NotificationItem, useOpenNotification } from "./notification-item";
import {
  useMarkAllNotificationsRead,
  useNotificationPreview,
  useUnreadCount,
} from "./use-notifications";

const PREVIEW_SIZE = 8;

export function NotificationBell() {
  const [open, setOpen] = React.useState(false);
  const { data: unread = 0 } = useUnreadCount();
  // The list loads only while the popover is open; the badge is the polled part.
  const { data, isLoading } = useNotificationPreview(PREVIEW_SIZE, open);
  const markAll = useMarkAllNotificationsRead();
  const openNotification = useOpenNotification(ROUTES.notifications);
  const rows = data?.rows ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            unread ? `Notifications, ${unread} unread` : "Notifications"
          }
        >
          <BellIcon />
          {unread > 0 && (
            <span className="bg-destructive absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] leading-none font-semibold text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(24rem,calc(100vw-2rem))] gap-0 p-0"
      >
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          <Button
            variant="ghost"
            size="xs"
            disabled={!unread || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheckIcon />
            Mark all read
          </Button>
        </div>

        <div className="max-h-96 divide-y overflow-y-auto">
          {isLoading ? (
            Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex gap-3 px-4 py-3">
                <Skeleton className="size-8 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))
          ) : rows.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center gap-2 px-4 py-10 text-center text-sm">
              <BellIcon className="size-6" />
              You&apos;re all caught up.
            </div>
          ) : (
            rows.map((row) => (
              <NotificationItem
                key={`${row.kind}:${row.id}`}
                notification={row}
                onOpen={(item) => {
                  setOpen(false);
                  openNotification(item);
                }}
              />
            ))
          )}
        </div>

        <div className="border-t p-1">
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link href={ROUTES.notifications} onClick={() => setOpen(false)}>
              View all notifications
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
