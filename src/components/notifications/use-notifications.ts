"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";

import {
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationActionState,
} from "@/actions/notifications";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface MyNotificationRow {
  id: string;
  kind: "personal" | "broadcast";
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface MyNotificationsPage {
  rows: MyNotificationRow[];
  /** Pass back as `cursor` for the next page; null when there's nothing older. */
  nextCursor: string | null;
}

export const myNotificationKeys = {
  all: ["me", "notifications"] as const,
  lists: () => [...myNotificationKeys.all, "list"] as const,
  preview: (limit: number) =>
    [...myNotificationKeys.lists(), "preview", limit] as const,
  feed: (unread: boolean) =>
    [...myNotificationKeys.lists(), "feed", { unread }] as const,
  unreadCount: () => [...myNotificationKeys.all, "unread-count"] as const,
};

const UNREAD_POLL_MS = 60_000;
const FEED_PAGE_SIZE = 15;

async function fetchNotifications(params: {
  limit: number;
  cursor?: string;
  unread?: boolean;
}): Promise<MyNotificationsPage> {
  const { data } = await api.get<ApiResponse<MyNotificationsPage>>(
    "/me/notifications",
    {
      params: {
        limit: params.limit,
        cursor: params.cursor,
        // Omitted when false, so the default query stays "all".
        unread: params.unread ? true : undefined,
      },
    },
  );
  return data.data ?? { rows: [], nextCursor: null };
}

async function fetchUnreadCount(): Promise<number> {
  const { data } = await api.get<ApiResponse<{ count: number }>>(
    "/me/notifications/unread-count",
  );
  return data.data?.count ?? 0;
}

// TanStack pauses the interval in background tabs, so idle tabs cost nothing.
export function useUnreadCount() {
  return useQuery({
    queryKey: myNotificationKeys.unreadCount(),
    queryFn: fetchUnreadCount,
    refetchInterval: UNREAD_POLL_MS,
    refetchOnWindowFocus: true,
  });
}

/** Latest few, for the bell popover. */
export function useNotificationPreview(limit: number, enabled: boolean) {
  return useQuery({
    queryKey: myNotificationKeys.preview(limit),
    queryFn: () => fetchNotifications({ limit }),
    enabled,
  });
}

/** Full feed with "load more" (keyset cursor). */
export function useNotificationFeed({ unread }: { unread: boolean }) {
  return useInfiniteQuery({
    queryKey: myNotificationKeys.feed(unread),
    queryFn: ({ pageParam }) =>
      fetchNotifications({ limit: FEED_PAGE_SIZE, cursor: pageParam, unread }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

async function unwrap(state: NotificationActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

type CachedList = MyNotificationsPage | InfiniteData<MyNotificationsPage>;

/** Optimistically flips cached rows to read in every list shape; the refetch on settle reconciles. */
function markCachedRead(
  queryClient: QueryClient,
  matches: (row: MyNotificationRow) => boolean,
) {
  const now = new Date().toISOString();
  const flip = (page: MyNotificationsPage): MyNotificationsPage => ({
    ...page,
    rows: page.rows.map((row) =>
      row.readAt || !matches(row) ? row : { ...row, readAt: now },
    ),
  });
  queryClient.setQueriesData<CachedList>(
    { queryKey: myNotificationKeys.lists() },
    (old) => {
      if (!old) return old;
      return "pages" in old
        ? { ...old, pages: old.pages.map(flip) }
        : flip(old);
    },
  );
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (row: Pick<MyNotificationRow, "id" | "kind">) =>
      markNotificationRead({ kind: row.kind, id: row.id }).then(unwrap),
    onMutate: (target) => {
      markCachedRead(
        queryClient,
        (row) => row.id === target.id && row.kind === target.kind,
      );
      queryClient.setQueryData<number>(myNotificationKeys.unreadCount(), (n) =>
        n ? n - 1 : 0,
      );
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: myNotificationKeys.all }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markAllNotificationsRead().then(unwrap),
    onMutate: () => {
      markCachedRead(queryClient, () => true);
      queryClient.setQueryData<number>(myNotificationKeys.unreadCount(), 0);
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: myNotificationKeys.all }),
  });
}
