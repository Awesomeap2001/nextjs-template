import { type Metadata } from "next";

import { can } from "@/constants/rbac";
import { requirePermission } from "@/server/auth/admin";
import { BlogTable } from "./blog-table";

export const metadata: Metadata = {
  title: "Blog",
  description: "Write, publish and manage blog posts.",
};

export default async function AdminBlogPage() {
  const admin = await requirePermission("blog.view");
  return <BlogTable canManage={can(admin, "blog.manage")} />;
}
