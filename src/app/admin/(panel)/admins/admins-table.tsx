"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { ADMIN_ROLE_KEYS, ADMIN_ROLES } from "@/constants/rbac";
import { resetAdminTotp } from "@/actions/admin";
import { AdminSessionsDialog } from "@/components/admin/admin-sessions-dialog";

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
import { ImagePreviewDialog } from "@/components/image-preview";
import { useDebounce } from "@/hooks/use-debounce";

import { getColumns } from "./columns";
import { AdminFormDialog } from "./admin-form-dialog";
import {
  useAdmins,
  useDeleteAdmin,
  type AdminRoleFilter,
  type AdminRow,
} from "./use-admins";

// New filters go here: add a field + an action case that also resets `page`.
interface TableState {
  page: number;
  pageSize: number;
  sorting: { columnId: string | null; direction: SortDirection };
  search: string;
  role: AdminRoleFilter;
}

type TableAction =
  | { type: "setPage"; page: number }
  | { type: "setPageSize"; pageSize: number }
  | { type: "setSorting"; sorting: TableState["sorting"] }
  | { type: "setSearch"; search: string }
  | { type: "setRole"; role: AdminRoleFilter }
  | { type: "resetPage" };

const initialTableState: TableState = {
  page: 1,
  pageSize: 10,
  sorting: { columnId: null, direction: null },
  search: "",
  role: "all",
};

// Whitelists for URL-provided values — never trust a pasted link.
const SORTABLE_COLUMNS = new Set([
  "name",
  "email",
  "role",
  "createdAt",
  "updatedAt",
]);
const PAGE_SIZES = new Set([10, 20, 30, 50, 100]);
const ROLES = new Set<string>(ADMIN_ROLE_KEYS);

function stateFromUrl(params: {
  get(name: string): string | null;
}): TableState {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const sort = params.get("sort");
  const direction = params.get("direction");
  const role = params.get("role") as AdminRoleFilter | null;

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
    role: role && ROLES.has(role) ? role : "all",
  };
}

// Defaults are omitted so the bare /admin/admins URL stays clean.
function urlFromState(state: TableState, search: string): string {
  const params = new URLSearchParams();
  if (state.page > 1) params.set("page", String(state.page));
  if (state.pageSize !== 10) params.set("pageSize", String(state.pageSize));
  if (state.sorting.columnId && state.sorting.direction) {
    params.set("sort", state.sorting.columnId);
    params.set("direction", state.sorting.direction);
  }
  if (search) params.set("search", search);
  if (state.role !== "all") params.set("role", state.role);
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
    case "setRole":
      return { ...state, role: action.role, page: 1 };
    case "resetPage":
      return state.page === 1 ? state : { ...state, page: 1 };
  }
}

interface AdminsTableProps {
  currentAdminId: string;
  currentRole: string;
  /** Without `admins.manage` the table is read-only. */
  canManage: boolean;
}

export function AdminsTable({
  currentAdminId,
  currentRole,
  canManage,
}: AdminsTableProps) {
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
  const [editingAdmin, setEditingAdmin] = React.useState<AdminRow | null>(null);
  const [deletingAdmin, setDeletingAdmin] = React.useState<AdminRow | null>(
    null,
  );
  const [resettingTotp, setResettingTotp] = React.useState<AdminRow | null>(
    null,
  );
  const [sessionsAdmin, setSessionsAdmin] = React.useState<AdminRow | null>(
    null,
  );
  const [previewAdmin, setPreviewAdmin] = React.useState<AdminRow | null>(null);

  const { data, isLoading, isFetching } = useAdmins({
    page: table.page,
    pageSize: table.pageSize,
    sort: table.sorting.columnId,
    direction: table.sorting.direction,
    search: debouncedSearch,
    role: table.role,
  });

  const deleteAdmin = useDeleteAdmin();

  const columns = React.useMemo(
    () =>
      getColumns({
        currentAdminId,
        currentRole,
        canManage,
        onPreview: setPreviewAdmin,
        onEdit: (admin) => {
          setEditingAdmin(admin);
          setFormOpen(true);
        },
        onDelete: setDeletingAdmin,
        onResetTotp: setResettingTotp,
        onSessions: setSessionsAdmin,
      }),
    [currentAdminId, currentRole, canManage],
  );

  return (
    <div className="space-y-4">
      <AdminHeader
        title="Admins"
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditingAdmin(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon />
              Add admin
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          placeholder="Search admins…"
          value={table.search}
          onValueChange={(search) => dispatch({ type: "setSearch", search })}
          className="w-full sm:w-64"
        />
        <div className="flex items-center gap-2">
          <Select
            value={table.role}
            onValueChange={(value) =>
              dispatch({ type: "setRole", role: value as AdminRoleFilter })
            }
          >
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ADMIN_ROLE_KEYS.map((role) => (
                <SelectItem key={role} value={role}>
                  {ADMIN_ROLES[role].label}
                </SelectItem>
              ))}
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
        emptyMessage="No admins found."
      />

      <AdminFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingAdmin(null);
        }}
        admin={editingAdmin}
        currentAdminId={currentAdminId}
        currentRole={currentRole}
      />

      <AdminSessionsDialog
        open={sessionsAdmin !== null}
        onOpenChange={(open) => {
          if (!open) setSessionsAdmin(null);
        }}
        // Self-view goes through the "own sessions" path (enables bulk sign-out).
        adminId={
          sessionsAdmin?.id === currentAdminId ? undefined : sessionsAdmin?.id
        }
        adminLabel={
          sessionsAdmin?.id === currentAdminId
            ? undefined
            : sessionsAdmin?.email
        }
      />

      <AlertDialog
        open={resettingTotp !== null}
        onOpenChange={(open) => {
          if (!open) setResettingTotp(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset two-factor auth?</AlertDialogTitle>
            <AlertDialogDescription>
              {resettingTotp?.email} will be able to sign in with just their
              password until they set up 2FA again. Use this when an admin has
              lost access to their authenticator.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!resettingTotp) return;
                const result = await resetAdminTotp(resettingTotp.id);
                if (result.error) toast.error(result.error);
                else toast.success(result.success);
                setResettingTotp(null);
              }}
            >
              Reset 2FA
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deletingAdmin !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingAdmin(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this admin?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingAdmin?.email} will lose access to the admin panel. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteAdmin.isPending}
              onClick={() => {
                if (!deletingAdmin) return;
                deleteAdmin.mutate(deletingAdmin.id, {
                  onSuccess: (state) => {
                    toast.success(state.success);
                    setDeletingAdmin(null);
                  },
                  onError: (err) => {
                    toast.error(err.message);
                    setDeletingAdmin(null);
                  },
                });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {previewAdmin?.image && (
        <ImagePreviewDialog
          images={[
            {
              src: previewAdmin.image,
              alt: previewAdmin.name,
              caption: previewAdmin.name,
            },
          ]}
          open
          onOpenChange={(open) => {
            if (!open) setPreviewAdmin(null);
          }}
        />
      )}
    </div>
  );
}
