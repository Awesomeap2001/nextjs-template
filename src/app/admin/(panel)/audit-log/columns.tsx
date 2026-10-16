"use client";

import { EyeIcon } from "lucide-react";

import { auditActionLabel } from "@/constants/audit";
import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { type ColumnDef } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { type AuditLogEntry } from "./use-audit-logs";

export interface AuditRowActions {
  onView: (entry: AuditLogEntry) => void;
  onFilterActor: (entry: AuditLogEntry) => void;
  onFilterTarget: (entry: AuditLogEntry) => void;
}

const isFailure = (action: string) => action.endsWith("_failed");

export function AuditActionBadge({ action }: { action: string }) {
  return (
    <Badge variant={isFailure(action) ? "destructive" : "secondary"}>
      {auditActionLabel(action)}
    </Badge>
  );
}

function FilterButton({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="max-w-56 truncate text-left decoration-dotted underline-offset-4 hover:underline"
    >
      {children}
    </button>
  );
}

export function getColumns(
  actions: AuditRowActions,
): ColumnDef<AuditLogEntry>[] {
  return [
    {
      id: "createdAt",
      header: "Time",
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
      id: "action",
      header: "Action",
      accessorKey: "action",
      cell: ({ row }) => <AuditActionBadge action={row.action} />,
    },
    {
      id: "actor",
      header: "Actor",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          {row.actorId ? (
            <FilterButton
              title="Show everything this actor did"
              onClick={() => actions.onFilterActor(row)}
            >
              {row.actorLabel ?? row.actorId}
            </FilterButton>
          ) : (
            <span className="max-w-56 truncate">
              {row.actorLabel ??
                (row.actorType === "system" ? "System" : "Unknown")}
            </span>
          )}
          <span className="text-muted-foreground text-xs capitalize">
            {row.actorType}
          </span>
        </div>
      ),
    },
    {
      id: "target",
      header: "Target",
      cell: ({ row }) =>
        row.targetType && row.targetId ? (
          <div className="flex flex-col gap-0.5">
            <FilterButton
              title="Show all activity on this record"
              onClick={() => actions.onFilterTarget(row)}
            >
              {row.targetLabel ?? row.targetId}
            </FilterButton>
            <span className="text-muted-foreground text-xs capitalize">
              {row.targetType}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      id: "ip",
      header: "IP",
      accessorKey: "ip",
      cell: ({ value }) => (
        <span className="text-muted-foreground font-mono text-xs">
          {typeof value === "string" ? value : "—"}
        </span>
      ),
    },
    {
      id: "details",
      header: "",
      sticky: "right",
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => actions.onView(row)}
          >
            <EyeIcon />
            <span className="sr-only">View details</span>
          </Button>
        </div>
      ),
    },
  ];
}
