"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminDeleteNotification,
  adminSendNotification,
  type AdminNotificationActionState,
} from "@/actions/admin-notifications";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SendNotificationInput } from "@/validations/notifications";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface SentNotificationRow {
  id: string;
  title: string;
  body: string;
  link: string | null;
  audience: "all" | "selected";
  recipientCount: number;
  readCount: number;
  createdAt: string;
  senderName: string | null;
  senderEmail: string | null;
  [key: string]: unknown;
}

export interface SentNotificationsParams {
  page: number;
  pageSize: number;
  search: string;
}

export const sentNotificationKeys = {
  all: ["admin", "notifications"] as const,
  list: (params: SentNotificationsParams) =>
    [...sentNotificationKeys.all, params] as const,
};

async function fetchSentNotifications(params: SentNotificationsParams) {
  const { data } = await api.get<
    ApiResponse<{ rows: SentNotificationRow[]; totalCount: number }>
  >("/admin/notifications", {
    params: { ...params, search: params.search || undefined },
  });
  return data.data ?? { rows: [], totalCount: 0 };
}

export function useSentNotifications(params: SentNotificationsParams) {
  return useQuery({
    queryKey: sentNotificationKeys.list(params),
    queryFn: () => fetchSentNotifications(params),
    placeholderData: keepPreviousData,
  });
}

async function unwrap(state: AdminNotificationActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({ queryKey: sentNotificationKeys.all });
}

export function useSendNotification() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (input: SendNotificationInput) =>
      adminSendNotification(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useDeleteNotification() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (id: string) => adminDeleteNotification(id).then(unwrap),
    onSuccess: invalidate,
  });
}
