"use client";

import * as React from "react";

import { DataTable, type SortDirection } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { AdminHeader } from "@/components/admin/admin-header";

import { columns } from "./columns";
import { useUsers } from "./use-users";

/**
 * Client-side users listing. Owns the table state (page, page size, sorting,
 * search) and feeds it to both the `useUsers` query and the controlled
 * `DataTable`. Search is debounced; any state change that narrows results
 * resets to page 1.
 */
export function UsersTable() {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [sorting, setSorting] = React.useState<{
    columnId: string | null;
    direction: SortDirection;
  }>({ columnId: null, direction: null });
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Debounce the search box so we don't fire a query on every keystroke.
  React.useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const { data, isLoading } = useUsers({
    page,
    pageSize,
    sort: sorting.columnId,
    direction: sorting.direction,
    search: debouncedSearch,
  });

  return (
    <div className="space-y-4">
      <AdminHeader
        title="Users"
        actions={
          <Input
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
        }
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
        sorting={sorting}
        onSortingChange={(next) => {
          setSorting(next);
          setPage(1);
        }}
        isLoading={isLoading}
        emptyMessage="No users found."
      />
    </div>
  );
}
