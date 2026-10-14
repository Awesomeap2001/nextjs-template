"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  adminDeletePost,
  adminSetPostStatus,
  type AdminBlogActionState,
} from "@/actions/admin-blog";
import { api } from "@/lib/api-client";
import { type ApiResponse } from "@/server/api/response";
import { type SortDirection } from "@/components/ui/data-table";
import { type BlogPostStatus } from "@/validations/blog";

// Timestamps arrive as ISO strings — JSON has no Date type.
export interface AdminBlogPostRow {
  id: string;
  title: string;
  slug: string;
  status: BlogPostStatus;
  coverImage: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  authorName: string | null;
  tags: { name: string; slug: string }[];
  [key: string]: unknown;
}

interface ListBlogPostsResponse {
  rows: AdminBlogPostRow[];
  totalCount: number;
}

export type BlogStatusFilter = "all" | BlogPostStatus;

export interface UseBlogPostsParams {
  page: number;
  pageSize: number;
  sort: string | null;
  direction: SortDirection;
  search: string;
  status: BlogStatusFilter;
}

export const blogKeys = {
  all: ["admin", "blog"] as const,
  list: (params: UseBlogPostsParams) =>
    [...blogKeys.all, "list", params] as const,
  tags: () => [...blogKeys.all, "tags"] as const,
};

async function fetchBlogPosts(
  params: UseBlogPostsParams,
): Promise<ListBlogPostsResponse> {
  const sorted = params.sort && params.direction;
  const { data } = await api.get<ApiResponse<ListBlogPostsResponse>>(
    "/admin/blog",
    {
      params: {
        page: params.page,
        pageSize: params.pageSize,
        sort: sorted ? params.sort : undefined,
        direction: sorted ? params.direction : undefined,
        search: params.search || undefined,
        status: params.status === "all" ? undefined : params.status,
      },
    },
  );
  return data.data ?? { rows: [], totalCount: 0 };
}

export function useBlogPosts(params: UseBlogPostsParams) {
  return useQuery({
    queryKey: blogKeys.list(params),
    queryFn: () => fetchBlogPosts(params),
    placeholderData: keepPreviousData,
  });
}

export function useBlogTags() {
  return useQuery({
    queryKey: blogKeys.tags(),
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<string[]>>("/admin/blog/tags");
      return data.data ?? [];
    },
    staleTime: 60_000,
  });
}

/** Cover picker + editor uploads. `key` is what gets saved; `url` is for display. */
export async function uploadBlogImage(file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<ApiResponse<{ key: string; url: string }>>(
    "/admin/blog/images",
    formData,
  );
  if (!data.data) throw new Error("Upload failed");
  return data.data;
}

// Actions return `{ error }`; useMutation needs a throw for `onError` to fire.
async function unwrap(state: AdminBlogActionState) {
  if (state.error) throw new Error(state.error);
  return state;
}

function useInvalidateBlog() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: blogKeys.all });
}

export function useDeleteBlogPost() {
  const invalidate = useInvalidateBlog();
  return useMutation({
    mutationFn: (id: string) => adminDeletePost(id).then(unwrap),
    onSuccess: invalidate,
  });
}

export function useSetBlogPostStatus() {
  const invalidate = useInvalidateBlog();
  return useMutation({
    mutationFn: (input: { id: string; status: BlogPostStatus }) =>
      adminSetPostStatus(input).then(unwrap),
    onSuccess: invalidate,
  });
}
