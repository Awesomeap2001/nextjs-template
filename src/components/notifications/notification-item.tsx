"use client";

import { useRouter } from "next/navigation";
import {
  MegaphoneIcon,
  ShieldAlertIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";

import {
  isInternalLink,
  notificationCategory,
  type NotificationCategory,
} from "@/constants/notifications";
import { formatTimeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";

import {
  useMarkNotificationRead,
  type MyNotificationRow,
} from "./use-notifications";

const CATEGORY_ICONS: Record<NotificationCategory, LucideIcon> = {
  security: ShieldAlertIcon,
  account: UserRoundIcon,
  announcement: MegaphoneIcon,
};

/**
 * Marks the row read, then follows its link (re-checked as internal). Rows
 * without a link go to `fallback` — the bell passes the notifications page so
 * a click always lands somewhere; the page itself passes none and stays put.
 */
export function useOpenNotification(fallback?: string) {
  const router = useRouter();
  const markRead = useMarkNotificationRead();
  return (row: MyNotificationRow) => {
    if (!row.readAt) markRead.mutate(row);
    const target = isInternalLink(row.link) ? row.link : fallback;
    if (target) router.push(target);
  };
}

export function NotificationItem({
  notification,
  onOpen,
  clamp = true,
}: {
  notification: MyNotificationRow;
  onOpen: (row: MyNotificationRow) => void;
  /** Two-line body in the bell; the full page shows everything. */
  clamp?: boolean;
}) {
  const Icon = CATEGORY_ICONS[notificationCategory(notification.type)];
  const unread = !notification.readAt;

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={cn(
        "hover:bg-muted/60 flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
        unread && "bg-muted/40",
      )}
    >
      <span className="bg-muted text-muted-foreground mt-0.5 grid size-8 shrink-0 place-items-center rounded-full">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span
            className={cn(
              "text-sm leading-snug",
              unread ? "font-semibold" : "font-medium",
            )}
          >
            {notification.title}
          </span>
          {unread && (
            <span
              aria-label="Unread"
              className="bg-primary mt-1.5 size-2 shrink-0 rounded-full"
            />
          )}
        </span>
        <span
          className={cn(
            "text-muted-foreground mt-0.5 block text-sm leading-relaxed whitespace-pre-line",
            clamp && "line-clamp-2",
          )}
        >
          {notification.body}
        </span>
        <span className="text-muted-foreground mt-1 block text-xs">
          {formatTimeAgo(notification.createdAt)}
        </span>
      </span>
    </button>
  );
}
