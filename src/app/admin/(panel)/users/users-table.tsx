"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  BadgeCheckIcon,
  BadgeXIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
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
import { Button } from "@/components/ui/button";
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
import { ExportCsvButton } from "@/components/admin/export-csv-button";
import { ImagePreviewDialog } from "@/components/image-preview";
import { useDebounce } from "@/hooks/use-debounce";
import { impersonateUser } from "@/actions/impersonation";

import { getColumns } from "./columns";
import { UserFormDialog } from "./user-form-dialog";
import {
  useBulkUpdateUsers,
  useDeleteUser,
  useSetUserVerified,
  useUsers,
  type AdminUserRow,
  type UserStatusFilter,
} from "./use-users";

// New filters go here: add a field + an action case that also resets `page`.
interface TableState {
  page: number;
  pageSize: number;
  sorting: { columnId: string | null; direction: SortDirection };
  search: string;
  status: UserStatusFilter;
}

type TableAction =
  | { type: "setPage"; page: number }
  | { type: "setPageSize"; pageSize: number }
  | { type: "setSorting"; sorting: TableState["sorting"] }
  | { type: "setSearch"; search: string }
  | { type: "setStatus"; status: UserStatusFilter }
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
  "emailVerified",
  "createdAt",
  "updatedAt",
]);
const PAGE_SIZES = new Set([10, 20, 30, 50, 100]);
const STATUSES = new Set<UserStatusFilter>(["verified", "unverified"]);

function stateFromUrl(params: {
  get(name: string): string | null;
}): TableState {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const sort = params.get("sort");
  const direction = params.get("direction");
  const status = params.get("status") as UserStatusFilter | null;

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

// Defaults are omitted so the bare /admin/users URL stays clean.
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
    case "setSearch":
      return { ...state, search: action.search };
    case "setStatus":
      return { ...state, status: action.status, page: 1 };
    case "resetPage":
      return state.page === 1 ? state : { ...state, page: 1 };
  }
}

export function UsersTable({
  canManage,
  canImpersonate,
}: {
  canManage: boolean;
  canImpersonate: boolean;
}) {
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

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingUser, setEditingUser] = React.useState<AdminUserRow | null>(
    null,
  );
  const [deletingUser, setDeletingUser] = React.useState<AdminUserRow | null>(
    null,
  );
  const [previewUser, setPreviewUser] = React.useState<AdminUserRow | null>(
    null,
  );
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [bulkDeleteOpen, setBulkDeleteOpen] = React.useState(false);

  const { data, isLoading, isFetching } = useUsers({
    page: table.page,
    pageSize: table.pageSize,
    sort: table.sorting.columnId,
    direction: table.sorting.direction,
    search: debouncedSearch,
    status: table.status,
  });

  const deleteUser = useDeleteUser();
  const setVerified = useSetUserVerified();
  const bulkUpdate = useBulkUpdateUsers();

  const rows = React.useMemo(() => data?.rows ?? [], [data]);
  // Selection is scoped to the visible page: ids from other pages/filters drop out.
  const selectedRows = rows.filter((row) => selectedIds.has(row.id));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;

  const runBulk = (action: "delete" | "verify" | "unverify") =>
    bulkUpdate.mutate(
      { ids: selectedRows.map((row) => row.id), action },
      {
        onSuccess: (state) => {
          toast.success(state.success);
          setSelectedIds(new Set());
        },
        onError: (err) => toast.error(err.message),
        onSettled: () => setBulkDeleteOpen(false),
      },
    );

  const columns = React.useMemo(
    () =>
      getColumns({
        onPreview: setPreviewUser,
        canManage,
        selection: canManage
          ? {
              isSelected: (user) => selectedIds.has(user.id),
              toggle: (user) =>
                setSelectedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(user.id)) next.delete(user.id);
                  else next.add(user.id);
                  return next;
                }),
              allSelected,
              someSelected: selectedRows.length > 0,
              toggleAll: () =>
                setSelectedIds(
                  allSelected ? new Set() : new Set(rows.map((r) => r.id)),
                ),
            }
          : undefined,
        onEdit: (user) => {
          setEditingUser(user);
          setFormOpen(true);
        },
        onDelete: setDeletingUser,
        onToggleVerified: (user) =>
          setVerified.mutate(
            { id: user.id, verified: !user.emailVerified },
            {
              onSuccess: (state) => toast.success(state.success),
              onError: (err) => toast.error(err.message),
            },
          ),
        onImpersonate: canImpersonate
          ? async (user) => {
              // On success the action redirects; only errors come back.
              const result = await impersonateUser(user.id);
              if (result?.error) toast.error(result.error);
            }
          : undefined,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canManage, canImpersonate, selectedIds, rows, allSelected],
  );

  return (
    <div className="space-y-4">
      <AdminHeader
        title="Users"
        actions={
          <div className="flex items-center gap-2">
            <ExportCsvButton
              path="/admin/users/export"
              params={{
                sort:
                  table.sorting.columnId && table.sorting.direction
                    ? table.sorting.columnId
                    : undefined,
                direction:
                  table.sorting.columnId && table.sorting.direction
                    ? table.sorting.direction
                    : undefined,
                search: debouncedSearch,
                status: table.status === "all" ? undefined : table.status,
              }}
            />
            {canManage && (
              <Button
                onClick={() => {
                  setEditingUser(null);
                  setFormOpen(true);
                }}
              >
                <PlusIcon />
                Add user
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          placeholder="Search users…"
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
                status: value as UserStatusFilter,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="unverified">Unverified</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedRows.length > 0 && (
        <div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm">
          <span className="font-medium tabular-nums">
            {selectedRows.length} selected
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={bulkUpdate.isPending}
              onClick={() => runBulk("verify")}
            >
              <BadgeCheckIcon />
              Mark verified
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={bulkUpdate.isPending}
              onClick={() => runBulk("unverify")}
            >
              <BadgeXIcon />
              Mark unverified
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={bulkUpdate.isPending}
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2Icon />
              Delete
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds(new Set())}
            >
              <XIcon />
              Clear
            </Button>
          </div>
        </div>
      )}

      <DataTable
        data={rows}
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
        emptyMessage="No users found."
      />

      <UserFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingUser(null);
        }}
        user={editingUser}
      />

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedRows.length}{" "}
              {selectedRows.length === 1 ? "user" : "users"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              They will no longer be able to sign in and will disappear from
              this list. Their emails stay reserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={bulkUpdate.isPending}
              onClick={(event) => {
                // Keep the dialog open until the mutation settles.
                event.preventDefault();
                runBulk("delete");
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deletingUser !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingUser(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this user?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingUser?.email} will no longer be able to sign in and will
              disappear from this list. Their email stays reserved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteUser.isPending}
              onClick={() => {
                if (!deletingUser) return;
                deleteUser.mutate(deletingUser.id, {
                  onSuccess: (state) => {
                    toast.success(state.success);
                    setDeletingUser(null);
                  },
                  onError: (err) => {
                    toast.error(err.message);
                    setDeletingUser(null);
                  },
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {previewUser?.image && (
        <ImagePreviewDialog
          images={[
            {
              src: previewUser.image,
              alt: previewUser.name ?? previewUser.email,
              caption: previewUser.name ?? previewUser.email,
            },
          ]}
          open
          onOpenChange={(open) => {
            if (!open) setPreviewUser(null);
          }}
        />
      )}
    </div>
  );
}
