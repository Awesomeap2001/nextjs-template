"use client";

import { format, parseISO } from "date-fns";
import Link from "next/link";
import {
  BadgeCheckIcon,
  BadgeXIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
  VenetianMaskIcon,
} from "lucide-react";

import { auditLogHref } from "@/constants/audit";
import { formatDateTime } from "@/lib/date";
import { type ColumnDef } from "@/components/ui/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { type AdminUserRow } from "./use-users";

export interface UserRowActions {
  /** Open the avatar in the image preview lightbox. */
  onPreview: (user: AdminUserRow) => void;
  canManage: boolean;
  onEdit: (user: AdminUserRow) => void;
  onDelete: (user: AdminUserRow) => void;
  onToggleVerified: (user: AdminUserRow) => void;
  /** Omit to hide the menu item. */
  onImpersonate?: (user: AdminUserRow) => void | Promise<void>;
  /** Omit to hide the checkbox column. */
  selection?: {
    isSelected: (user: AdminUserRow) => boolean;
    toggle: (user: AdminUserRow) => void;
    allSelected: boolean;
    someSelected: boolean;
    toggleAll: () => void;
  };
}

// Factory (not a const) — the actions column needs the table's handlers.
export function getColumns(actions: UserRowActions): ColumnDef<AdminUserRow>[] {
  const { selection } = actions;
  const selectColumn: ColumnDef<AdminUserRow>[] = selection
    ? [
        {
          id: "select",
          header: () => (
            <Checkbox
              aria-label="Select all on this page"
              checked={
                selection.allSelected
                  ? true
                  : selection.someSelected
                    ? "indeterminate"
                    : false
              }
              onCheckedChange={selection.toggleAll}
            />
          ),
          cell: ({ row }) => (
            <Checkbox
              aria-label={`Select ${row.email}`}
              checked={selection.isSelected(row)}
              onCheckedChange={() => selection.toggle(row)}
            />
          ),
        },
      ]
    : [];

  return [
    ...selectColumn,
    {
      id: "name",
      header: "Name",
      accessorKey: "name",
      enableSorting: true,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          {row.image ? (
            <button
              type="button"
              aria-label="Preview avatar"
              className="cursor-zoom-in rounded-full"
              onClick={() => actions.onPreview(row)}
            >
              <Avatar size="sm">
                <AvatarImage src={row.image} alt={row.name ?? ""} />
                <AvatarFallback>
                  {(row.name ?? row.email).charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </button>
          ) : (
            <Avatar size="sm">
              <AvatarFallback>
                {(row.name ?? row.email).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <span className="font-medium">{row.name ?? "—"}</span>
        </div>
      ),
    },
    {
      id: "email",
      header: "Email",
      accessorKey: "email",
      enableSorting: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.email}</span>
      ),
    },
    {
      id: "dob",
      header: "Date of birth",
      accessorKey: "dob",
      enableSorting: true,
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {/* Plain "yyyy-MM-dd" calendar date — formatDateTime would shift it
              to the app timezone and could show the wrong day */}
          {row.dob ? format(parseISO(row.dob), "dd MMM yyyy") : "—"}
        </span>
      ),
    },
    {
      id: "emailVerified",
      header: "Status",
      accessorKey: "emailVerified",
      enableSorting: true,
      cell: ({ row }) =>
        row.emailVerified ? (
          <Badge variant="secondary">Verified</Badge>
        ) : (
          <Badge variant="outline">Unverified</Badge>
        ),
    },
    {
      id: "createdAt",
      header: "Created",
      accessorKey: "createdAt",
      enableSorting: true,
      cell: ({ value }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDateTime(value)}
        </span>
      ),
    },
    {
      id: "updatedAt",
      header: "Updated",
      accessorKey: "updatedAt",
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
              {actions.canManage && (
                <>
                  <DropdownMenuItem onClick={() => actions.onEdit(row)}>
                    <PencilIcon />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => actions.onToggleVerified(row)}
                  >
                    {row.emailVerified ? <BadgeXIcon /> : <BadgeCheckIcon />}
                    {row.emailVerified ? "Mark unverified" : "Mark verified"}
                  </DropdownMenuItem>
                </>
              )}
              {actions.onImpersonate && (
                <DropdownMenuItem onClick={() => actions.onImpersonate?.(row)}>
                  <VenetianMaskIcon />
                  Impersonate
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link
                  href={auditLogHref(
                    { targetType: "user", targetId: row.id },
                    row.email,
                  )}
                >
                  <HistoryIcon />
                  View activity
                </Link>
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
