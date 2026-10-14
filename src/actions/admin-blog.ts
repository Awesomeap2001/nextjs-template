"use server";

import { revalidatePath } from "next/cache";

import { ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { requireAdmin } from "@/server/auth/admin";
import {
  createBlogPost,
  deleteBlogPost,
  setBlogPostStatus,
  updateBlogPost,
} from "@/services/blog";
import {
  blogPostSchema,
  setBlogPostStatusSchema,
  updateBlogPostSchema,
  type BlogPostInput,
  type BlogPostStatus,
  type UpdateBlogPostInput,
} from "@/validations/blog";

export interface AdminBlogActionState {
  error?: string;
  success?: string;
  id?: string;
}

function revalidateBlog() {
  revalidatePath(ROUTES.blog, "layout");
}

export async function adminCreatePost(
  input: BlogPostInput,
): Promise<AdminBlogActionState> {
  const admin = await requireAdmin();

  const parsed = blogPostSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const post = await createBlogPost(parsed.data, admin.id);
  logger.info("Admin created blog post", { postId: post.id, by: admin.id });
  revalidateBlog();
  return {
    id: post.id,
    success:
      parsed.data.status === "published" ? "Post published" : "Draft saved",
  };
}

export async function adminUpdatePost(
  input: UpdateBlogPostInput,
): Promise<AdminBlogActionState> {
  await requireAdmin();

  const parsed = updateBlogPostSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { id, ...data } = parsed.data;

  if (!(await updateBlogPost(id, data))) return { error: "Post not found" };
  revalidateBlog();
  return {
    id,
    success: data.status === "published" ? "Post updated" : "Draft saved",
  };
}

export async function adminSetPostStatus(input: {
  id: string;
  status: BlogPostStatus;
}): Promise<AdminBlogActionState> {
  await requireAdmin();

  const parsed = setBlogPostStatusSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  const post = await setBlogPostStatus(parsed.data.id, parsed.data.status);
  if (!post) return { error: "Post not found" };
  revalidateBlog();
  return {
    success:
      parsed.data.status === "published"
        ? "Post published"
        : "Post unpublished",
  };
}

export async function adminDeletePost(
  id: string,
): Promise<AdminBlogActionState> {
  const admin = await requireAdmin();

  const parsed = updateBlogPostSchema.shape.id.safeParse(id);
  if (!parsed.success) return { error: "Invalid input" };

  if (!(await deleteBlogPost(parsed.data))) return { error: "Post not found" };
  logger.info("Admin deleted blog post", { postId: parsed.data, by: admin.id });
  revalidateBlog();
  return { success: "Post deleted" };
}
