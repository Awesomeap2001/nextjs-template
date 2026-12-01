import { apiSuccess, withAdminHandler } from "@/server/api";
import { listAllTagNames } from "@/services/blog";

export const GET = withAdminHandler(
  async () => apiSuccess(await listAllTagNames(), "Tags fetched"),
  "blog.view",
);
