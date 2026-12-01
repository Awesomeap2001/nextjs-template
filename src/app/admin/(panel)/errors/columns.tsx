"use client";

import {
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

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
import { type ErrorStatus } from "@/validations/errors";

import { type ErrorGroupRow } from "./use-errors";

export function ErrorStatusBadge({ status }: { status: string }) {
  if (status === "open") return <Badge variant="destructive">Open</Badge>;
  if (status === "resolved") return <Badge variant="secondary">Resolved</Badge>;
  return <Badge variant="outline">Ignored</Badge>;
}

export interface ErrorRowActions {
  canManage: boolean;
  onView: (row: ErrorGroupRow) => void;
  onSetStatus: (row: ErrorGroupRow, status: ErrorStatus) => void;
  onDelete: (row: ErrorGroupRow) => void;
}

export function getColumns(
  actions: ErrorRowActions,
): ColumnDef<ErrorGroupRow>[] {
  return [
    {
      id: "message",
      header: "Error",
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => actions.onView(row)}
          className="grid max-w-md cursor-pointer text-left"
        >
          <span className="truncate font-medium underline-offset-4 hover:underline">
            {row.name}: {row.message}
          </span>
          <span className="text-muted-foreground truncate font-mono text-xs">
            {row.source}
            {row.lastPath && ` · ${row.lastPath}`}
          </span>
        </button>
      ),
    },
    {
      id: "count",
      header: "Events",
      accessorKey: "count",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.count.toLocaleString()}</span>
      ),
    },
    {
      id: "lastSeenAt",
      header: "Last seen",
      accessorKey: "lastSeenAt",
      cell: ({ row }) => (
        <span
          className="text-muted-foreground whitespace-nowrap"
          title={formatDateTime(row.lastSeenAt)}
        >
          {formatTimeAgo(row.lastSeenAt)}
        </span>
      ),
    },
    {
      id: "firstSeenAt",
      header: "First seen",
      accessorKey: "firstSeenAt",
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDateTime(row.firstSeenAt)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      cell: ({ row }) => <ErrorStatusBadge status={row.status} />,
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
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => actions.onView(row)}>
                <EyeIcon />
                View
              </DropdownMenuItem>
              {actions.canManage && (
                <>
                  {row.status !== "resolved" && (
                    <DropdownMenuItem
                      onClick={() => actions.onSetStatus(row, "resolved")}
                    >
                      <CheckIcon />
                      Resolve
                    </DropdownMenuItem>
                  )}
                  {row.status !== "ignored" && (
                    <DropdownMenuItem
                      onClick={() => actions.onSetStatus(row, "ignored")}
                    >
                      <EyeOffIcon />
                      Ignore
                    </DropdownMenuItem>
                  )}
                  {row.status !== "open" && (
                    <DropdownMenuItem
                      onClick={() => actions.onSetStatus(row, "open")}
                    >
                      <RotateCcwIcon />
                      Reopen
                    </DropdownMenuItem>
                  )}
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
