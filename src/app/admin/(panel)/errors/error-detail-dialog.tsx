"use client";

import { toast } from "sonner";

import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { type ErrorStatus } from "@/validations/errors";

import { ErrorStatusBadge } from "./columns";
import { useErrorGroup, useSetErrorStatus } from "./use-errors";

export function ErrorDetailDialog({
  groupId,
  onOpenChange,
  canManage,
}: {
  groupId: string | null;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
}) {
  return (
    <Dialog open={groupId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        {groupId && <ErrorDetail groupId={groupId} canManage={canManage} />}
      </DialogContent>
    </Dialog>
  );
}

function ErrorDetail({
  groupId,
  canManage,
}: {
  groupId: string;
  canManage: boolean;
}) {
  const { data: group, isLoading, error } = useErrorGroup(groupId);
  const setStatus = useSetErrorStatus();

  if (isLoading) {
    return (
      <div className="space-y-3">
        <DialogTitle className="sr-only">Loading error</DialogTitle>
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (!group) {
    return (
      <DialogHeader>
        <DialogTitle>Error not found</DialogTitle>
        <DialogDescription>{error?.message}</DialogDescription>
      </DialogHeader>
    );
  }

  const changeStatus = (status: ErrorStatus) =>
    setStatus.mutate(
      { ids: [group.id], status },
      {
        onSuccess: (state) => toast.success(state.success),
        onError: (err) => toast.error(err.message),
      },
    );

  return (
    <>
      <DialogHeader>
        <div className="flex items-start justify-between gap-3 pr-8">
          <DialogTitle className="leading-snug break-words">
            {group.name}: {group.message}
          </DialogTitle>
          <ErrorStatusBadge status={group.status} />
        </div>
        <DialogDescription>
          {group.count.toLocaleString()} events · first seen{" "}
          {formatDateTime(group.firstSeenAt)} · last seen{" "}
          {formatTimeAgo(group.lastSeenAt)}
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[55vh] space-y-3 overflow-y-auto">
        {group.events.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No stored events (ignored, or past retention).
          </p>
        ) : (
          group.events.map((event, i) => (
            <details
              key={event.id}
              open={i === 0}
              className="bg-muted/40 rounded-lg border p-3 text-sm"
            >
              <summary className="cursor-pointer space-x-2">
                <span className="font-medium">
                  {formatDateTime(event.createdAt)}
                </span>
                {event.method && (
                  <span className="font-mono text-xs">{event.method}</span>
                )}
                {event.path && (
                  <span className="text-muted-foreground font-mono text-xs">
                    {event.path}
                  </span>
                )}
              </summary>
              <div className="mt-2 space-y-2">
                {event.digest && (
                  <p className="text-muted-foreground text-xs">
                    Error ID: <span className="font-mono">{event.digest}</span>
                  </p>
                )}
                {event.metadata && (
                  <pre className="text-muted-foreground overflow-x-auto font-mono text-xs">
                    {JSON.stringify(event.metadata, null, 2)}
                  </pre>
                )}
                <pre className="bg-background overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed">
                  {event.stack ?? event.message}
                </pre>
              </div>
            </details>
          ))
        )}
      </div>

      {canManage && (
        <DialogFooter>
          {group.status !== "ignored" && (
            <Button
              variant="outline"
              disabled={setStatus.isPending}
              onClick={() => changeStatus("ignored")}
            >
              Ignore
            </Button>
          )}
          {group.status === "open" ? (
            <Button
              disabled={setStatus.isPending}
              onClick={() => changeStatus("resolved")}
            >
              Resolve
            </Button>
          ) : (
            <Button
              disabled={setStatus.isPending}
              onClick={() => changeStatus("open")}
            >
              Reopen
            </Button>
          )}
        </DialogFooter>
      )}
    </>
  );
}
