"use client";

import * as React from "react";
import { BellIcon, CheckCheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  NotificationItem,
  useOpenNotification,
} from "@/components/notifications/notification-item";
import {
  useMarkAllNotificationsRead,
  useNotificationFeed,
  useUnreadCount,
} from "@/components/notifications/use-notifications";

export function NotificationsList() {
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useNotificationFeed({ unread: unreadOnly });
  const { data: unread = 0 } = useUnreadCount();
  const markAll = useMarkAllNotificationsRead();
  const openNotification = useOpenNotification();

  const rows = data?.pages.flatMap((page) => page.rows) ?? [];

  const filters = [
    { label: "All", value: false },
    { label: unread ? `Unread (${unread})` : "Unread", value: true },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="bg-muted inline-flex rounded-lg p-1" role="tablist">
          {filters.map((filter) => (
            <button
              key={filter.label}
              type="button"
              role="tab"
              aria-selected={unreadOnly === filter.value}
              onClick={() => setUnreadOnly(filter.value)}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition-colors",
                unreadOnly === filter.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!unread || markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          <CheckCheckIcon />
          Mark all read
        </Button>
      </div>

      <div
        className={cn(
          "bg-card divide-y overflow-hidden rounded-xl border transition-opacity",
          // Dim only on background refetches; loading more has its own spinner.
          isFetching && !isLoading && !isFetchingNextPage && "opacity-70",
        )}
      >
        {isLoading ? (
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex gap-3 px-4 py-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))
        ) : rows.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center gap-2 px-4 py-16 text-center text-sm">
            <BellIcon className="size-7" />
            {unreadOnly ? "No unread notifications." : "No notifications yet."}
          </div>
        ) : (
          rows.map((row) => (
            <NotificationItem
              key={`${row.kind}:${row.id}`}
              notification={row}
              onOpen={openNotification}
              clamp={false}
            />
          ))
        )}
      </div>

      {hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {isFetchingNextPage && <Spinner className="size-4" />}
            {isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
