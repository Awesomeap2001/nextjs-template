"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createAdmin,
  deleteAdmin,
  updateAdmin,
  type AdminActionState,
} from "@/actions/admin";
import { type AdminRole } from "@/constants/rbac";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SortDirection } from "@/components/ui/data-table";
import {
  type AdminCreateAdminInput,
  type AdminUpdateAdminInput,
} from "@/validations/admin";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface AdminRow {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  createdAt: string;
  updatedAt: string | null;
  [key: string]: unknown;
}

export interface ListAdminsResponse {
  rows: AdminRow[];
  totalCount: number;
}

export type AdminRoleFilter = "all" | AdminRole;

export interface UseAdminsParams {
  page: number;
  pageSize: number;
  sort: string | null;
  direction: SortDirection;
  search: string;
  role: AdminRoleFilter;
}

export const adminsKeys = {
  all: ["admin", "admins"] as const,
  list: (params: UseAdminsParams) => [...adminsKeys.all, params] as const,
};

async function fetchAdmins(
  params: UseAdminsParams,
): Promise<ListAdminsResponse> {
  const { data } = await api.get<ApiResponse<ListAdminsResponse>>(
    "/admin/admins",
    {
      params: {
        page: params.page,
        pageSize: params.pageSize,
        sort: params.sort && params.direction ? params.sort : undefined,
        direction:
          params.sort && params.direction ? params.direction : undefined,
        search: params.search || undefined,
        role: params.role === "all" ? undefined : params.role,
      },
    },
  );
  return data.data ?? { rows: [], totalCount: 0 };
}

// `keepPreviousData` so pagination/sorting don't flash an empty table.
export function useAdmins(params: UseAdminsParams) {
  return useQuery({
    queryKey: adminsKeys.list(params),
    queryFn: () => fetchAdmins(params),
    placeholderData: keepPreviousData,
  });
}

// Actions return `{ error }`; useMutation needs a throw for `onError` to fire.
async function unwrap(state: AdminActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidateAdmins() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: adminsKeys.all });
}

export function useCreateAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    mutationFn: (input: AdminCreateAdminInput) =>
      createAdmin(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useUpdateAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    mutationFn: (input: AdminUpdateAdminInput) =>
      updateAdmin(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useDeleteAdmin() {
  const invalidate = useInvalidateAdmins();
  return useMutation({
    mutationFn: (id: string) => deleteAdmin(id).then(unwrap),
    onSuccess: invalidate,
  });
}
