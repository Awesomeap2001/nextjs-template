import { z } from "zod";

import { apiSuccess, HttpError, withAdminHandler } from "@/server/api";
import { getErrorGroup } from "@/services/errors";

export const GET = withAdminHandler<{ params: Promise<{ id: string }> }>(
  async (_req, { params }) => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw HttpError.notFound();
    const group = await getErrorGroup(id);
    if (!group) throw HttpError.notFound("Error not found");
    return apiSuccess(group, "Error fetched");
  },
  "errors.view",
);
