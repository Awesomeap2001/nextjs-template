import { z } from "zod";

export const ERROR_STATUSES = ["open", "resolved", "ignored"] as const;
export const errorStatusSchema = z.enum(ERROR_STATUSES);

/** Query for `GET /api/admin/errors`. */
export const listErrorGroupsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  status: errorStatusSchema.optional(),
  search: z.string().trim().max(255).optional(),
});

export const setErrorStatusSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
  status: errorStatusSchema,
});

export type ErrorStatus = z.infer<typeof errorStatusSchema>;
export type ListErrorGroupsQuery = z.infer<typeof listErrorGroupsQuerySchema>;
export type SetErrorStatusInput = z.infer<typeof setErrorStatusSchema>;
