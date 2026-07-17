"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminDeleteContactMessage,
  adminUpdateContactStatus,
  type AdminContactActionState,
} from "@/actions/admin-contact";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SortDirection } from "@/components/ui/data-table";
import {
  type ContactStatus,
  type UpdateContactMessageStatusInput,
} from "@/validations/contact";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface ContactMessageRow {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  // Plain string — the DB column isn't an enum, don't pretend it is.
  status: string;
  createdAt: string;
  updatedAt: string | null;
  [key: string]: unknown;
}

export interface ListMessagesResponse {
  rows: ContactMessageRow[];
  totalCount: number;
}

export type MessageStatusFilter = "all" | ContactStatus;

export interface UseMessagesParams {
  page: number;
  pageSize: number;
  sort: string | null;
  direction: SortDirection;
  search: string;
  status: MessageStatusFilter;
}

export const messagesKeys = {
  all: ["admin", "messages"] as const,
  list: (params: UseMessagesParams) => [...messagesKeys.all, params] as const,
};

async function fetchMessages(
  params: UseMessagesParams,
): Promise<ListMessagesResponse> {
  const { data } = await api.get<ApiResponse<ListMessagesResponse>>(
    "/admin/messages",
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
export function useMessages(params: UseMessagesParams) {
  return useQuery({
    queryKey: messagesKeys.list(params),
    queryFn: () => fetchMessages(params),
    placeholderData: keepPreviousData,
  });
}

// Actions return `{ error }`; useMutation needs a throw for `onError` to fire.
async function unwrap(state: AdminContactActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidateMessages() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: messagesKeys.all });
}

export function useSetMessageStatus() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: (input: UpdateContactMessageStatusInput) =>
      adminUpdateContactStatus(input).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useDeleteMessage() {
  const invalidate = useInvalidateMessages();
  return useMutation({
    mutationFn: (id: string) => adminDeleteContactMessage(id).then(unwrap),
    onSuccess: invalidate,
  });
}
