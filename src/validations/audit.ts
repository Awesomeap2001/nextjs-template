import { z } from "zod";

import {
  AUDIT_ACTOR_TYPES,
  AUDIT_CATEGORIES,
  AUDIT_TARGET_TYPES,
} from "@/constants/audit";

const categoryIds = Object.keys(AUDIT_CATEGORIES) as [
  keyof typeof AUDIT_CATEGORIES,
  ...(keyof typeof AUDIT_CATEGORIES)[],
];

const isoDate = z.string().date().nullish();

export const listAuditLogsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(100).default(20),
    search: z.string().trim().max(255).optional(),
    category: z.enum(categoryIds).nullish(),
    actorType: z.enum(AUDIT_ACTOR_TYPES).nullish(),
    actorId: z.string().uuid().nullish(),
    targetType: z.enum(AUDIT_TARGET_TYPES).nullish(),
    targetId: z.string().max(100).nullish(),
    // Calendar days (yyyy-MM-dd) in the app timezone; the service resolves the bounds.
    from: isoDate,
    to: isoDate,
  })
  .refine((q) => !q.targetId || q.targetType, {
    message: "targetId requires targetType",
    path: ["targetId"],
  });

export type ListAuditLogsQuery = z.infer<typeof listAuditLogsQuerySchema>;
