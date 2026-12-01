"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminDeleteErrorGroup,
  adminSetErrorStatus,
  type AdminErrorActionState,
} from "@/actions/admin-errors";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import {
  type ErrorStatus,
  type SetErrorStatusInput,
} from "@/validations/errors";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface ErrorGroupRow {
  id: string;
  name: string;
  message: string;
  source: string;
  lastPath: string | null;
  status: ErrorStatus;
  count: number;
  firstSeenAt: string;
  lastSeenAt: string;
  [key: string]: unknown;
}

export interface ErrorEventRow {
  id: string;
  message: string;
  stack: string | null;
  digest: string | null;
  method: string | null;
  path: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface ErrorGroupDetail extends ErrorGroupRow {
  fingerprint: string;
  resolvedAt: string | null;
  events: ErrorEventRow[];
}

export type ErrorStatusFilter = "all" | ErrorStatus;

export interface ErrorGroupsParams {
  page: number;
  pageSize: number;
  search: string;
  status: ErrorStatusFilter;
}

export const errorKeys = {
  all: ["admin", "errors"] as const,
  list: (params: ErrorGroupsParams) =>
    [...errorKeys.all, "list", params] as const,
  detail: (id: string) => [...errorKeys.all, "detail", id] as const,
};

async function fetchErrorGroups(params: ErrorGroupsParams) {
  const { data } = await api.get<
    ApiResponse<{ rows: ErrorGroupRow[]; totalCount: number }>
  >("/admin/errors", {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search || undefined,
      status: params.status === "all" ? undefined : params.status,
    },
  });
  return data.data ?? { rows: [], totalCount: 0 };
}

export function useErrorGroups(params: ErrorGroupsParams) {
  return useQuery({
    queryKey: errorKeys.list(params),
    queryFn: () => fetchErrorGroups(params),
    placeholderData: keepPreviousData,
  });
}

async function fetchErrorGroup(id: string) {
  const { data } = await api.get<ApiResponse<ErrorGroupDetail>>(
    `/admin/errors/${id}`,
  );
  if (!data.data) throw new Error("Error not found");
  return data.data;
}

export function useErrorGroup(id: string | null) {
  return useQuery({
    queryKey: errorKeys.detail(id ?? ""),
    queryFn: () => fetchErrorGroup(id!),
    enabled: !!id,
  });
}

async function unwrap(state: AdminErrorActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: errorKeys.all });
}

export function useSetErrorStatus() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: SetErrorStatusInput) =>
      adminSetErrorStatus(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useDeleteErrorGroup() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => adminDeleteErrorGroup(id).then(unwrap),
    onSuccess: invalidate,
  });
}
