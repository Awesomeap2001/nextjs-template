"use client";

import Link from "next/link";
import { ArrowRightIcon, ExternalLinkIcon } from "lucide-react";

import { ROUTES } from "@/constants";
import {
  AUDIT_ACTIONS,
  AUDIT_CATEGORIES,
  type AuditAction,
} from "@/constants/audit";
import { formatDateTime } from "@/lib/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { AuditActionBadge } from "./columns";
import { type AuditLogEntry } from "./use-audit-logs";

type Change = { from: unknown; to: unknown };

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return JSON.stringify(value);
}

function humanize(key: string) {
  const words = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}

function isChangeMap(value: unknown): value is Record<string, Change> {
  return (
    !!value &&
    typeof value === "object" &&
    Object.values(value).every(
      (change) => !!change && typeof change === "object" && "from" in change,
    )
  );
}

export function AuditEntryDialog({
  entry,
  onOpenChange,
}: {
  entry: AuditLogEntry | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {entry && <EntryView entry={entry} />}
      </DialogContent>
    </Dialog>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

function EntryView({ entry }: { entry: AuditLogEntry }) {
  const { changes, ...rest } = entry.metadata ?? {};
  const category =
    entry.action in AUDIT_ACTIONS
      ? AUDIT_CATEGORIES[AUDIT_ACTIONS[entry.action as AuditAction].category]
      : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2">
          <AuditActionBadge action={entry.action} />
          <span className="text-muted-foreground font-mono text-xs font-normal">
            {entry.action}
          </span>
        </DialogTitle>
        <DialogDescription>
          {formatDateTime(entry.createdAt, "dd MMM yyyy, hh:mm:ss a")}
          {category && ` · ${category}`}
        </DialogDescription>
      </DialogHeader>

      <dl className="divide-y">
        <Row label="Actor">
          <span className="capitalize">{entry.actorType}</span>
          {entry.actorLabel && ` · ${entry.actorLabel}`}
          {entry.actorId && (
            <span className="text-muted-foreground block font-mono text-xs">
              {entry.actorId}
            </span>
          )}
        </Row>
        {entry.targetType && (
          <Row label="Target">
            <span className="capitalize">{entry.targetType}</span>
            {entry.targetLabel && ` · ${entry.targetLabel}`}
            {entry.targetId && (
              <span className="text-muted-foreground block font-mono text-xs">
                {entry.targetId}
              </span>
            )}
          </Row>
        )}
        <Row label="IP address">
          <span className="font-mono text-xs">{entry.ip ?? "—"}</span>
        </Row>
        <Row label="User agent">
          <span className="text-muted-foreground text-xs">
            {entry.userAgent ?? "—"}
          </span>
        </Row>
        {isChangeMap(changes) && Object.keys(changes).length > 0 && (
          <Row label="Changes">
            <ul className="space-y-1.5">
              {Object.entries(changes).map(([field, change]) => (
                <li key={field} className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium">{humanize(field)}</span>
                  <span className="text-muted-foreground line-through">
                    {formatValue(change.from)}
                  </span>
                  <ArrowRightIcon className="text-muted-foreground size-3.5" />
                  <span>{formatValue(change.to)}</span>
                </li>
              ))}
            </ul>
          </Row>
        )}
        {Object.entries(rest).map(([key, value]) => (
          <Row key={key} label={humanize(key)}>
            {formatValue(value)}
          </Row>
        ))}
      </dl>

      {entry.targetType === "post" && entry.action !== "post.delete" && (
        <Button variant="outline" size="sm" className="self-start" asChild>
          <Link href={`${ROUTES.adminBlog}/${entry.targetId}/edit`}>
            <ExternalLinkIcon />
            Open post
          </Link>
        </Button>
      )}
    </>
  );
}
