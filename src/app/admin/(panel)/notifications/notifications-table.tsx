"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLinkIcon, PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { formatDateTime } from "@/lib/date";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AdminHeader } from "@/components/admin/admin-header";
import { SearchInput } from "@/components/search-input";
import { useDebounce } from "@/hooks/use-debounce";

import { AudienceBadge, getColumns } from "./columns";
import { SendNotificationDialog } from "./send-notification-dialog";
import {
  useDeleteNotification,
  useSentNotifications,
  type SentNotificationRow,
} from "./use-sent-notifications";

export function NotificationsTable({ canSend }: { canSend: boolean }) {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [sendOpen, setSendOpen] = React.useState(false);
  const [viewing, setViewing] = React.useState<SentNotificationRow | null>(
    null,
  );
  const [deleting, setDeleting] = React.useState<SentNotificationRow | null>(
    null,
  );

  const { data, isLoading, isFetching } = useSentNotifications({
    page,
    pageSize,
    search: debouncedSearch,
  });
  const deleteNotification = useDeleteNotification();

  const columns = React.useMemo(
    () => getColumns({ onView: setViewing, onDelete: setDeleting, canSend }),
    [canSend],
  );

  return (
    <div className="space-y-4">
      <AdminHeader
        title="Notifications"
        actions={
          canSend && (
            <Button onClick={() => setSendOpen(true)}>
              <PlusIcon />
              New notification
            </Button>
          )
        }
      />

      <SearchInput
        placeholder="Search sent notifications…"
        value={search}
        onValueChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        className="w-full sm:w-64"
      />

      <DataTable
        data={data?.rows ?? []}
        columns={columns}
        page={page}
        pageSize={pageSize}
        totalCount={data?.totalCount ?? 0}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyMessage="No notifications sent yet."
      />

      <SendNotificationDialog open={sendOpen} onOpenChange={setSendOpen} />

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="leading-snug">
                  {viewing.title}
                </DialogTitle>
                <DialogDescription>
                  {formatDateTime(viewing.createdAt)} ·{" "}
                  {viewing.senderName ?? viewing.senderEmail ?? "Deleted admin"}
                </DialogDescription>
              </DialogHeader>
              <p className="text-sm leading-relaxed whitespace-pre-line">
                {viewing.body}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <AudienceBadge row={viewing} />
                <span className="text-muted-foreground tabular-nums">
                  {viewing.readCount} of {viewing.recipientCount} read
                </span>
                {viewing.link && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={viewing.link} target="_blank">
                      <ExternalLinkIcon />
                      {viewing.link}
                    </Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this notification?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; disappears for every recipient,
              read or not. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteNotification.isPending}
              onClick={() => {
                if (!deleting) return;
                deleteNotification.mutate(deleting.id, {
                  onSuccess: (state) => toast.success(state.success),
                  onError: (err) => toast.error(err.message),
                  onSettled: () => setDeleting(null),
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
