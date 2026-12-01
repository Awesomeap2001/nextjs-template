"use server";

import { revalidatePath } from "next/cache";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { ROUTES } from "@/constants";
import { logger } from "@/lib/logger";
import { adminActor, audit, diffFields } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import {
  createBlogPost,
  deleteBlogPost,
  getBlogPostById,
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
  if (!can(admin, "blog.manage")) return { error: PERMISSION_DENIED };

  const parsed = blogPostSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const post = await createBlogPost(parsed.data, admin.id);
  logger.info("Admin created blog post", { postId: post.id, by: admin.id });
  await audit({
    action: "post.create",
    actor: adminActor(admin),
    target: { type: "post", id: post.id, label: parsed.data.title },
    metadata: { status: parsed.data.status },
  });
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
  const admin = await requireAdmin();
  if (!can(admin, "blog.manage")) return { error: PERMISSION_DENIED };

  const parsed = updateBlogPostSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { id, ...data } = parsed.data;

  const before = await getBlogPostById(id);
  if (!before || !(await updateBlogPost(id, data))) {
    return { error: "Post not found" };
  }
  await audit({
    action: "post.update",
    actor: adminActor(admin),
    target: { type: "post", id, label: data.title },
    metadata: {
      changes: diffFields(before, { title: data.title, status: data.status }, [
        "title",
        "status",
      ]),
    },
  });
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
  const admin = await requireAdmin();
  if (!can(admin, "blog.manage")) return { error: PERMISSION_DENIED };

  const parsed = setBlogPostStatusSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid input" };

  const before = await getBlogPostById(parsed.data.id);
  const post = before
    ? await setBlogPostStatus(parsed.data.id, parsed.data.status)
    : null;
  if (!before || !post) return { error: "Post not found" };
  if (before.status !== parsed.data.status) {
    await audit({
      action:
        parsed.data.status === "published" ? "post.publish" : "post.unpublish",
      actor: adminActor(admin),
      target: { type: "post", id: parsed.data.id, label: before.title },
    });
  }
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
  if (!can(admin, "blog.manage")) return { error: PERMISSION_DENIED };

  const parsed = updateBlogPostSchema.shape.id.safeParse(id);
  if (!parsed.success) return { error: "Invalid input" };

  const before = await getBlogPostById(parsed.data);
  if (!before || !(await deleteBlogPost(parsed.data))) {
    return { error: "Post not found" };
  }
  logger.info("Admin deleted blog post", { postId: parsed.data, by: admin.id });
  await audit({
    action: "post.delete",
    actor: adminActor(admin),
    target: { type: "post", id: parsed.data, label: before.title },
    metadata: { status: before.status, slug: before.slug },
  });
  revalidateBlog();
  return { success: "Post deleted" };
}
