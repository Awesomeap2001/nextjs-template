import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { env } from "@/lib/env";
import { requirePermission } from "@/server/auth/admin";
import { getBlogPostById } from "@/services/blog";
import { PostForm } from "../../post-form";

export const metadata: Metadata = {
  title: "Edit post",
  description: "Edit a blog post.",
};

export default async function EditBlogPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePermission("blog.manage");
  const { id } = await params;
  // Non-uuid ids would make Postgres throw on the uuid column — 404 instead.
  if (!z.string().uuid().safeParse(id).success) notFound();

  const post = await getBlogPostById(id);
  if (!post) notFound();

  return (
    <PostForm
      maxImageSizeMb={env.STORAGE_MAX_FILE_SIZE_MB}
      post={{
        id: post.id,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        coverImage: post.coverImage,
        coverUrl: post.coverUrl,
        tags: post.tags.map((t) => t.name),
        status: post.status === "published" ? "published" : "draft",
        publishedAt: post.publishedAt,
      }}
    />
  );
}
