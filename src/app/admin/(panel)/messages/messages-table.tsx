"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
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
import { DataTable, type SortDirection } from "@/components/ui/data-table";
import { SearchInput } from "@/components/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AdminHeader } from "@/components/admin/admin-header";
import { useDebounce } from "@/hooks/use-debounce";

import { getColumns } from "./columns";
import { ViewMessageDialog } from "./view-message-dialog";
import {
  useDeleteMessage,
  useMessages,
  type ContactMessageRow,
  type MessageStatusFilter,
} from "./use-messages";

// New filters go here: add a field + an action case that also resets `page`.
interface TableState {
  page: number;
  pageSize: number;
  sorting: { columnId: string | null; direction: SortDirection };
  search: string;
  status: MessageStatusFilter;
}

type TableAction =
  | { type: "setPage"; page: number }
  | { type: "setPageSize"; pageSize: number }
  | { type: "setSorting"; sorting: TableState["sorting"] }
  | { type: "setSearch"; search: string }
  | { type: "setStatus"; status: MessageStatusFilter }
  | { type: "resetPage" };

const initialTableState: TableState = {
  page: 1,
  pageSize: 10,
  sorting: { columnId: null, direction: null },
  search: "",
  status: "all",
};

// Whitelists for URL-provided values — never trust a pasted link.
const SORTABLE_COLUMNS = new Set([
  "name",
  "email",
  "subject",
  "status",
  "createdAt",
]);
const PAGE_SIZES = new Set([10, 20, 30, 50, 100]);
const STATUSES = new Set<MessageStatusFilter>(["new", "read", "resolved"]);

function stateFromUrl(params: {
  get(name: string): string | null;
}): TableState {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const sort = params.get("sort");
  const direction = params.get("direction");
  const status = params.get("status") as MessageStatusFilter | null;

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.has(pageSize) ? pageSize : 10,
    sorting:
      sort &&
      SORTABLE_COLUMNS.has(sort) &&
      (direction === "asc" || direction === "desc")
        ? { columnId: sort, direction }
        : initialTableState.sorting,
    search: params.get("search") ?? "",
    status: status && STATUSES.has(status) ? status : "all",
  };
}

// Defaults are omitted so the bare /admin/messages URL stays clean.
function urlFromState(state: TableState, search: string): string {
  const params = new URLSearchParams();
  if (state.page > 1) params.set("page", String(state.page));
  if (state.pageSize !== 10) params.set("pageSize", String(state.pageSize));
  if (state.sorting.columnId && state.sorting.direction) {
    params.set("sort", state.sorting.columnId);
    params.set("direction", state.sorting.direction);
  }
  if (search) params.set("search", search);
  if (state.status !== "all") params.set("status", state.status);
  const qs = params.toString();
  return qs ? `?${qs}` : window.location.pathname;
}

function tableReducer(state: TableState, action: TableAction): TableState {
  switch (action.type) {
    case "setPage":
      return { ...state, page: action.page };
    case "setPageSize":
      return { ...state, pageSize: action.pageSize, page: 1 };
    case "setSorting":
      return { ...state, sorting: action.sorting, page: 1 };
    // No page reset here — it fires with the DEBOUNCED search via `resetPage`.
    case "setSearch":
      return { ...state, search: action.search };
    case "setStatus":
      return { ...state, status: action.status, page: 1 };
    case "resetPage":
      return state.page === 1 ? state : { ...state, page: 1 };
  }
}

export function MessagesTable({ canManage }: { canManage: boolean }) {
  // State inits from the URL once; after that the URL just mirrors the reducer.
  const searchParams = useSearchParams();
  const [table, dispatch] = React.useReducer(
    tableReducer,
    searchParams,
    stateFromUrl,
  );
  const debouncedSearch = useDebounce(table.search, 300);

  // Skip the mount run — a shared "?page=3&search=x" link must keep its page.
  const isFirstSearch = React.useRef(true);
  React.useEffect(() => {
    if (isFirstSearch.current) {
      isFirstSearch.current = false;
      return;
    }
    dispatch({ type: "resetPage" });
  }, [debouncedSearch]);

  // replaceState = shallow (no server round-trip) and no history entry per click.
  React.useEffect(() => {
    window.history.replaceState(null, "", urlFromState(table, debouncedSearch));
  }, [table, debouncedSearch]);

  const [viewingMessage, setViewingMessage] =
    React.useState<ContactMessageRow | null>(null);
  const [deletingMessage, setDeletingMessage] =
    React.useState<ContactMessageRow | null>(null);

  const { data, isLoading, isFetching } = useMessages({
    page: table.page,
    pageSize: table.pageSize,
    sort: table.sorting.columnId,
    direction: table.sorting.direction,
    search: debouncedSearch,
    status: table.status,
  });

  const deleteMessage = useDeleteMessage();

  const columns = React.useMemo(
    () =>
      getColumns({
        onView: setViewingMessage,
        onDelete: setDeletingMessage,
        canManage,
      }),
    [canManage],
  );

  return (
    <div className="space-y-4">
      <AdminHeader title="Messages" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          placeholder="Search messages…"
          value={table.search}
          onValueChange={(search) => dispatch({ type: "setSearch", search })}
          className="w-full sm:w-64"
        />
        <div className="flex items-center gap-2">
          <Select
            value={table.status}
            onValueChange={(value) =>
              dispatch({
                type: "setStatus",
                status: value as MessageStatusFilter,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="read">Read</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <DataTable
        data={data?.rows ?? []}
        columns={columns}
        page={table.page}
        pageSize={table.pageSize}
        totalCount={data?.totalCount ?? 0}
        onPageChange={(page) => dispatch({ type: "setPage", page })}
        onPageSizeChange={(pageSize) =>
          dispatch({ type: "setPageSize", pageSize })
        }
        sorting={table.sorting}
        onSortingChange={(sorting) => dispatch({ type: "setSorting", sorting })}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyMessage="No messages found."
      />

      <ViewMessageDialog
        canManage={canManage}
        open={viewingMessage !== null}
        onOpenChange={(open) => {
          if (!open) setViewingMessage(null);
        }}
        message={viewingMessage}
      />

      <AlertDialog
        open={deletingMessage !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingMessage(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this message?</AlertDialogTitle>
            <AlertDialogDescription>
              The message from {deletingMessage?.email} will be permanently
              deleted. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMessage.isPending}
              onClick={() => {
                if (!deletingMessage) return;
                deleteMessage.mutate(deletingMessage.id, {
                  onSuccess: (state) => {
                    toast.success(state.success);
                    setDeletingMessage(null);
                  },
                  onError: (err) => {
                    toast.error(err.message);
                    setDeletingMessage(null);
                  },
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
