import { type Metadata } from "next";

import { requireAdmin } from "@/server/auth/admin";
import { BlogTable } from "./blog-table";

export const metadata: Metadata = {
  title: "Blog",
  description: "Write, publish and manage blog posts.",
};

export default async function AdminBlogPage() {
  await requireAdmin();
  return <BlogTable />;
}
