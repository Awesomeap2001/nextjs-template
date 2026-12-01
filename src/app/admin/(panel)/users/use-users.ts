"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminBulkUpdateUsers,
  adminCreateUser,
  adminDeleteUser,
  adminSetUserVerified,
  adminUpdateUser,
  type AdminUserActionState,
} from "@/actions/admin-users";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SortDirection } from "@/components/ui/data-table";
import {
  type AdminBulkUsersInput,
  type AdminCreateUserInput,
  type AdminUpdateUserInput,
} from "@/validations/admin";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string;
  emailVerified: string | null;
  image: string | null;
  dob: string | null;
  createdAt: string;
  updatedAt: string | null;
  [key: string]: unknown;
}

export interface ListUsersResponse {
  rows: AdminUserRow[];
  totalCount: number;
}

export type UserStatusFilter = "all" | "verified" | "unverified";

export interface UseUsersParams {
  page: number;
  pageSize: number;
  sort: string | null;
  direction: SortDirection;
  search: string;
  status: UserStatusFilter;
}

export const usersKeys = {
  all: ["admin", "users"] as const,
  list: (params: UseUsersParams) => [...usersKeys.all, params] as const,
};

async function fetchUsers(params: UseUsersParams): Promise<ListUsersResponse> {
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
        status: params.status === "all" ? undefined : params.status,
      },
    },
  );
  return data.data ?? { rows: [], totalCount: 0 };
}

// `keepPreviousData` so pagination/sorting don't flash an empty table.
export function useUsers(params: UseUsersParams) {
  return useQuery({
    queryKey: usersKeys.list(params),
    queryFn: () => fetchUsers(params),
    placeholderData: keepPreviousData,
  });
}

// Actions return `{ error }`; useMutation needs a throw for `onError` to fire.
async function unwrap(state: AdminUserActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidateUsers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: usersKeys.all });
}

export function useCreateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (input: AdminCreateUserInput) =>
      adminCreateUser(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useUpdateUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (input: AdminUpdateUserInput) =>
      adminUpdateUser(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useDeleteUser() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (id: string) => adminDeleteUser(id).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useSetUserVerified() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (input: { id: string; verified: boolean }) =>
      adminSetUserVerified(input.id, input.verified).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useBulkUpdateUsers() {
  const invalidate = useInvalidateUsers();
  return useMutation({
    mutationFn: (input: AdminBulkUsersInput) =>
      adminBulkUpdateUsers(input).then(unwrap),
    onSuccess: invalidate,
  });
}
