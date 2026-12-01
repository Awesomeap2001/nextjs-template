"use client";

import * as React from "react";
import { toast } from "sonner";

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
import { DataTable } from "@/components/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminHeader } from "@/components/admin/admin-header";
import { SearchInput } from "@/components/search-input";
import { useDebounce } from "@/hooks/use-debounce";

import { getColumns } from "./columns";
import { ErrorDetailDialog } from "./error-detail-dialog";
import {
  useDeleteErrorGroup,
  useErrorGroups,
  useSetErrorStatus,
  type ErrorGroupRow,
  type ErrorStatusFilter,
} from "./use-errors";

export function ErrorsTable({ canManage }: { canManage: boolean }) {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const [status, setStatus] = React.useState<ErrorStatusFilter>("open");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [viewingId, setViewingId] = React.useState<string | null>(null);
  const [deleting, setDeleting] = React.useState<ErrorGroupRow | null>(null);

  const { data, isLoading, isFetching } = useErrorGroups({
    page,
    pageSize,
    search: debouncedSearch,
    status,
  });
  const setErrorStatus = useSetErrorStatus();
  const deleteGroup = useDeleteErrorGroup();

  const columns = React.useMemo(
    () =>
      getColumns({
        canManage,
        onView: (row) => setViewingId(row.id),
        onDelete: setDeleting,
        onSetStatus: (row, next) =>
          setErrorStatus.mutate(
            { ids: [row.id], status: next },
            {
              onSuccess: (state) => toast.success(state.success),
              onError: (err) => toast.error(err.message),
            },
          ),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canManage],
  );

  return (
    <div className="space-y-4">
      <AdminHeader title="Errors" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          placeholder="Search message, path or Error ID…"
          value={search}
          onValueChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          className="w-full sm:w-72"
        />
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value as ErrorStatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="ignored">Ignored</SelectItem>
            <SelectItem value="all">All statuses</SelectItem>
          </SelectContent>
        </Select>
      </div>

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
        emptyMessage={
          status === "open" ? "No open errors." : "No errors found."
        }
      />

      <ErrorDetailDialog
        groupId={viewingId}
        canManage={canManage}
        onOpenChange={(open) => {
          if (!open) setViewingId(null);
        }}
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this error?</AlertDialogTitle>
            <AlertDialogDescription>
              The group and all its stored events are removed. If it happens
              again it comes back as a new error. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deleteGroup.isPending}
              onClick={() => {
                if (!deleting) return;
                deleteGroup.mutate(deleting.id, {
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
