"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SortDirection } from "@/components/ui/data-table";

/**
 * One row in the admin users table. NOTE: `emailVerified` is a `Date` in the
 * DB but arrives as an ISO string here — JSON has no Date type. The index
 * signature satisfies the `DataTable`'s `Record<string, unknown>` constraint.
 */
export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string;
  emailVerified: string | null;
  image: string | null;
  [key: string]: unknown;
}

export interface ListUsersResponse {
  rows: AdminUserRow[];
  totalCount: number;
}

export interface UseUsersParams {
  page: number;
  pageSize: number;
  sort: string | null;
  direction: SortDirection;
  search: string;
}

/** Stable, structured query keys so invalidation can target the list. */
export const usersKeys = {
  all: ["admin", "users"] as const,
  list: (params: UseUsersParams) => [...usersKeys.all, params] as const,
};

async function fetchUsers(params: UseUsersParams): Promise<ListUsersResponse> {
  // axios serializes `params` into the query string and omits `undefined`.
  const { data } = await api.get<ApiResponse<ListUsersResponse>>(
    "/admin/users",
    {
      params: {
        page: params.page,
        pageSize: params.pageSize,
        sort: params.sort && params.direction ? params.sort : undefined,
        direction:
          params.sort && params.direction ? params.direction : undefined,
        search: params.search || undefined,
      },
    },
  );
  // Unwrap the `{ success, message, data }` envelope.
  return data.data ?? { rows: [], totalCount: 0 };
}

/**
 * Client-side users query. `keepPreviousData` keeps the current page visible
 * while the next one loads, so pagination/sorting don't flash an empty table.
 */
export function useUsers(params: UseUsersParams) {
  return useQuery({
    queryKey: usersKeys.list(params),
    queryFn: () => fetchUsers(params),
    placeholderData: keepPreviousData,
  });
}
