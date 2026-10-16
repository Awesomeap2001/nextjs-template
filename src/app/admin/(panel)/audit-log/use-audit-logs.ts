"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminPurgeAuditLogs,
  type AdminAuditActionState,
} from "@/actions/admin-audit";
import {
  type AuditActorType,
  type AuditCategory,
  type AuditTargetType,
} from "@/constants/audit";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface AuditLogEntry {
  id: string;
  action: string;
  actorType: AuditActorType;
  actorId: string | null;
  actorLabel: string | null;
  targetType: AuditTargetType | null;
  targetId: string | null;
  targetLabel: string | null;
  metadata: Record<string, unknown> | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  [key: string]: unknown;
}

export interface ListAuditLogsResponse {
  rows: AuditLogEntry[];
  totalCount: number;
}

export interface UseAuditLogsParams {
  page: number;
  pageSize: number;
  search: string;
  category: AuditCategory | null;
  actorType: AuditActorType | null;
  actorId: string | null;
  targetType: AuditTargetType | null;
  targetId: string | null;
  /** Calendar days, `yyyy-MM-dd`. */
  from: string | null;
  to: string | null;
}

export const auditLogKeys = {
  all: ["admin", "audit-logs"] as const,
  list: (params: UseAuditLogsParams) => [...auditLogKeys.all, params] as const,
};

async function fetchAuditLogs(
  params: UseAuditLogsParams,
): Promise<ListAuditLogsResponse> {
  const { data } = await api.get<ApiResponse<ListAuditLogsResponse>>(
    "/admin/audit-logs",
    {
      // `undefined` drops a param; empty strings and nulls would fail the route's schema.
      params: Object.fromEntries(
        Object.entries(params).map(([key, value]) => [
          key,
          value === "" || value === null ? undefined : value,
        ]),
      ),
    },
  );
  return data.data ?? { rows: [], totalCount: 0 };
}

export function useAuditLogs(params: UseAuditLogsParams) {
  return useQuery({
    queryKey: auditLogKeys.list(params),
    queryFn: () => fetchAuditLogs(params),
    placeholderData: keepPreviousData,
  });
}

async function unwrap(state: AdminAuditActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

export function usePurgeAuditLogs() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminPurgeAuditLogs().then(unwrap),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: auditLogKeys.all }),
  });
}
