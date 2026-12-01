"use client";

import { EyeIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";

import { formatDateTime } from "@/lib/date";
import { cn } from "@/lib/utils";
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

import { type ContactMessageRow } from "./use-messages";

export function StatusBadge({ status }: { status: string }) {
  if (status === "new") return <Badge>New</Badge>;
  if (status === "read") return <Badge variant="secondary">Read</Badge>;
  return <Badge variant="outline">Resolved</Badge>;
}

export interface MessageRowActions {
  onView: (message: ContactMessageRow) => void;
  canManage: boolean;
  onDelete: (message: ContactMessageRow) => void;
}

export function getColumns(
  actions: MessageRowActions,
): ColumnDef<ContactMessageRow>[] {
  return [
    {
      id: "name",
      header: "From",
      accessorKey: "name",
      enableSorting: true,
      cell: ({ row }) => (
        <div className="grid">
          <span className="font-medium">{row.name}</span>
          <span className="text-muted-foreground text-xs">{row.email}</span>
        </div>
      ),
    },
    {
      id: "subject",
      header: "Subject",
      accessorKey: "subject",
      enableSorting: true,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => actions.onView(row)}
          title={row.subject}
          className={cn(
            "block max-w-64 cursor-pointer truncate text-left underline-offset-4 hover:underline",
            row.status === "new" && "font-semibold",
          )}
        >
          {row.subject}
        </button>
      ),
    },
    {
      id: "status",
      header: "Status",
      accessorKey: "status",
      enableSorting: true,
      cell: ({ row }) => <StatusBadge status={row.status} />,
    },
    {
      id: "createdAt",
      header: "Received",
      accessorKey: "createdAt",
      enableSorting: true,
      cell: ({ value }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDateTime(value)}
        </span>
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
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => actions.onView(row)}>
                <EyeIcon />
                View
              </DropdownMenuItem>
              {actions.canManage && (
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
