"use client";

import { EyeIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";

import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { type ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";

import { type SentNotificationRow } from "./use-sent-notifications";

export interface SentNotificationActions {
  onView: (row: SentNotificationRow) => void;
  canSend: boolean;
  onDelete: (row: SentNotificationRow) => void;
}

export function AudienceBadge({ row }: { row: SentNotificationRow }) {
  return (
    <Badge variant={row.audience === "all" ? "default" : "secondary"}>
      {row.audience === "all"
        ? "All users"
        : `${row.recipientCount} ${row.recipientCount === 1 ? "user" : "users"}`}
    </Badge>
  );
}

export function getColumns(
  actions: SentNotificationActions,
): ColumnDef<SentNotificationRow>[] {
  return [
    {
      id: "title",
      header: "Notification",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => actions.onView(row)}
          className="block max-w-md text-left"
        >
          <span className="block truncate font-medium hover:underline">
            {row.title}
          </span>
          <span className="text-muted-foreground block truncate text-xs">
            {row.body}
          </span>
        </button>
      ),
    },
    {
      id: "audience",
      header: "Audience",
      cell: ({ row }) => <AudienceBadge row={row} />,
    },
    {
      id: "read",
      header: "Read",
      cell: ({ row }) => {
        const pct = row.recipientCount
          ? Math.round((row.readCount / row.recipientCount) * 100)
          : 0;
        return (
          <div className="flex w-28 flex-col gap-1">
            <span className="text-xs tabular-nums">
              {row.readCount} / {row.recipientCount}
            </span>
            <Progress value={Math.min(pct, 100)} className="h-1.5" />
          </div>
        );
      },
    },
    {
      id: "sender",
      header: "Sent by",
      cell: ({ row }) => (
        <span className="text-muted-foreground block max-w-48 truncate">
          {row.senderName ?? row.senderEmail ?? "Deleted admin"}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Sent",
      accessorKey: "createdAt",
      cell: ({ row }) => (
        <div className="flex flex-col whitespace-nowrap">
          <span>{formatDateTime(row.createdAt)}</span>
          <span className="text-muted-foreground text-xs">
            {formatTimeAgo(row.createdAt)}
          </span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "",
      sticky: "right",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm">
                <MoreHorizontalIcon />
                <span className="sr-only">Open menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={() => actions.onView(row)}>
                <EyeIcon />
                View
              </DropdownMenuItem>
              {actions.canSend && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => actions.onDelete(row)}
                  >
                    <Trash2Icon />
                    Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];
}
