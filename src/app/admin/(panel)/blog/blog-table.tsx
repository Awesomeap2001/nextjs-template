"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";

import { ROUTES } from "@/constants";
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
import {
  useBlogPosts,
  useDeleteBlogPost,
  useSetBlogPostStatus,
  type AdminBlogPostRow,
  type BlogStatusFilter,
} from "./use-blog-posts";

interface TableState {
  page: number;
  pageSize: number;
  sorting: { columnId: string | null; direction: SortDirection };
  search: string;
  status: BlogStatusFilter;
}

type TableAction =
  | { type: "setPage"; page: number }
  | { type: "setPageSize"; pageSize: number }
  | { type: "setSorting"; sorting: TableState["sorting"] }
  | { type: "setSearch"; search: string }
  | { type: "setStatus"; status: BlogStatusFilter }
  | { type: "resetPage" };

const DEFAULT_SORTING: TableState["sorting"] = {
  columnId: null,
  direction: null,
};

// Whitelists for URL-provided values — never trust a pasted link.
const SORTABLE_COLUMNS = new Set([
  "title",
  "status",
  "publishedAt",
  "updatedAt",
]);
const PAGE_SIZES = new Set([10, 20, 30, 50, 100]);
const STATUSES = new Set<BlogStatusFilter>(["draft", "published"]);

function stateFromUrl(params: {
  get(name: string): string | null;
}): TableState {
  const page = Number(params.get("page"));
  const pageSize = Number(params.get("pageSize"));
  const sort = params.get("sort");
  const direction = params.get("direction");
  const status = params.get("status") as BlogStatusFilter | null;

  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: PAGE_SIZES.has(pageSize) ? pageSize : 10,
    sorting:
      sort &&
      SORTABLE_COLUMNS.has(sort) &&
      (direction === "asc" || direction === "desc")
        ? { columnId: sort, direction }
        : DEFAULT_SORTING,
    search: params.get("search") ?? "",
    status: status && STATUSES.has(status) ? status : "all",
  };
}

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

export function BlogTable({ canManage }: { canManage: boolean }) {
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

  React.useEffect(() => {
    window.history.replaceState(null, "", urlFromState(table, debouncedSearch));
  }, [table, debouncedSearch]);

  const [deleting, setDeleting] = React.useState<AdminBlogPostRow | null>(null);

  const { data, isLoading, isFetching } = useBlogPosts({
    page: table.page,
    pageSize: table.pageSize,
    sort: table.sorting.columnId,
    direction: table.sorting.direction,
    search: debouncedSearch,
    status: table.status,
  });

  const deletePost = useDeleteBlogPost();
  const setStatus = useSetBlogPostStatus();

  const columns = React.useMemo(
    () =>
      getColumns({
        canManage,
        onDelete: setDeleting,
        onToggleStatus: (post) =>
          setStatus.mutate(
            {
              id: post.id,
              status: post.status === "published" ? "draft" : "published",
            },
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
      <AdminHeader
        title="Blog"
        actions={
          canManage && (
            <Button asChild>
              <Link href={`${ROUTES.adminBlog}/new`}>
                <PlusIcon />
                New post
              </Link>
            </Button>
          )
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          placeholder="Search posts…"
          value={table.search}
          onValueChange={(search) => dispatch({ type: "setSearch", search })}
          className="w-full sm:w-64"
        />
        <Select
          value={table.status}
          onValueChange={(value) =>
            dispatch({ type: "setStatus", status: value as BlogStatusFilter })
          }
        >
          <SelectTrigger className="w-full sm:w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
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
        emptyMessage="No posts yet."
      />

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this post?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deleting?.title}&rdquo; and its images will be permanently
              deleted. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={deletePost.isPending}
              onClick={() => {
                if (!deleting) return;
                deletePost.mutate(deleting.id, {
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
