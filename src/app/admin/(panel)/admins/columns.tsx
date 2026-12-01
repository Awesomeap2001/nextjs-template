"use client";

import Link from "next/link";
import {
  HistoryIcon,
  MonitorSmartphoneIcon,
  MoreHorizontalIcon,
  PencilIcon,
  ShieldOffIcon,
  Trash2Icon,
} from "lucide-react";

import { adminRoleLabel, roleCovers } from "@/constants/rbac";
import { auditLogHref } from "@/constants/audit";
import { formatDateTime } from "@/lib/date";
import { type ColumnDef } from "@/components/ui/data-table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { type AdminRow } from "./use-admins";

export interface AdminRowActions {
  currentAdminId: string;
  currentRole: string;
  /** Without `admins.manage` the table is read-only. */
  canManage: boolean;
  /** Open the avatar in the image preview lightbox. */
  onPreview: (admin: AdminRow) => void;
  onEdit: (admin: AdminRow) => void;
  onDelete: (admin: AdminRow) => void;
  onResetTotp: (admin: AdminRow) => void;
  onSessions: (admin: AdminRow) => void;
}

export function getColumns(actions: AdminRowActions): ColumnDef<AdminRow>[] {
  const columns: ColumnDef<AdminRow>[] = [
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
                <AvatarImage src={row.image} alt={row.name} />
                <AvatarFallback>
                  {row.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </button>
          ) : (
            <Avatar size="sm">
              <AvatarFallback>
                {row.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          )}
          <span className="font-medium">{row.name}</span>
          {row.id === actions.currentAdminId && (
            <Badge variant="outline">You</Badge>
          )}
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
      id: "role",
      header: "Role",
      accessorKey: "role",
      enableSorting: true,
      cell: ({ row }) => (
        <Badge variant={row.role === "superadmin" ? "default" : "secondary"}>
          {adminRoleLabel(row.role)}
        </Badge>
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
  ];

  if (actions.canManage) {
    columns.push({
      id: "actions",
      header: "",
      sticky: "right",
      // Rows above the viewer's own access get no menu (the server refuses anyway).
      cell: ({ row }) =>
        roleCovers(actions.currentRole, row.role) && (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm">
                  <MoreHorizontalIcon />
                  <span className="sr-only">Open menu</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={() => actions.onEdit(row)}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => actions.onSessions(row)}>
                  <MonitorSmartphoneIcon />
                  Sessions
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={auditLogHref({ actorId: row.id }, row.email)}>
                    <HistoryIcon />
                    View activity
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={row.id === actions.currentAdminId}
                  onClick={() => actions.onResetTotp(row)}
                >
                  <ShieldOffIcon />
                  Reset 2FA
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={row.id === actions.currentAdminId}
                  onClick={() => actions.onDelete(row)}
                >
                  <Trash2Icon />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
    });
  }

  return columns;
}
