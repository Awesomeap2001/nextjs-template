import { type Metadata } from "next";

import { env } from "@/lib/env";
import { requirePermission } from "@/server/auth/admin";
import { PostForm } from "../post-form";

export const metadata: Metadata = {
  title: "New post",
  description: "Write a new blog post.",
};

export default async function NewBlogPostPage() {
  await requirePermission("blog.manage");
  return <PostForm maxImageSizeMb={env.STORAGE_MAX_FILE_SIZE_MB} />;
}
