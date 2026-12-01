import { type NextRequest } from "next/server";

import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { listBlogPostsAdmin } from "@/services/blog";
import { listBlogPostsQuerySchema } from "@/validations/blog";

export const GET = withAdminHandler(async (req: NextRequest) => {
  const parsed = listBlogPostsQuerySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams),
  );
  if (!parsed.success) {
    throw HttpError.badRequest("Invalid query", parsed.error.flatten());
  }
  return apiSuccess(await listBlogPostsAdmin(parsed.data), "Posts fetched");
}, "blog.view");
