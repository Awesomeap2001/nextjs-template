import { z } from "zod";

export const BLOG_POST_STATUSES = ["draft", "published"] as const;
export type BlogPostStatus = (typeof BLOG_POST_STATUSES)[number];

export const blogPostSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  excerpt: z.string().trim().max(300, "Keep it under 300 characters"),
  content: z
    .string()
    .max(200_000, "Content is too long")
    // Tags-only HTML (e.g. "<p></p>") counts as empty; images alone are content.
    .refine(
      (html) => /<img\b/i.test(html) || html.replace(/<[^>]*>/g, "").trim(),
      "Content is required",
    ),
  // Storage key from the blog image upload route — never a URL or another folder's key.
  coverImage: z
    .string()
    .regex(/^blog\/[\w-]+\.webp$/, "Invalid cover image")
    .nullish(),
  tags: z.array(z.string().trim().min(1).max(50)).max(10, "Up to 10 tags"),
  status: z.enum(BLOG_POST_STATUSES),
});

export type BlogPostInput = z.infer<typeof blogPostSchema>;

export const updateBlogPostSchema = blogPostSchema.extend({
  id: z.string().uuid(),
});

export type UpdateBlogPostInput = z.infer<typeof updateBlogPostSchema>;

export const setBlogPostStatusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(BLOG_POST_STATUSES),
});

export const listBlogPostsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(["title", "status", "publishedAt", "updatedAt"]).nullish(),
  direction: z.enum(["asc", "desc"]).nullish(),
  search: z.string().trim().max(255).optional(),
  status: z.enum(BLOG_POST_STATUSES).nullish(),
});

export const publicBlogQuerySchema = z.object({
  page: z.coerce.number().int().positive().catch(1),
});
