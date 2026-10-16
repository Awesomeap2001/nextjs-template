import { z } from "zod";

import { INTERNAL_LINK_PATTERN } from "@/constants/notifications";

export const MAX_NOTIFICATION_RECIPIENTS = 500;

export const sendNotificationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title is required")
      .max(120, "Keep the title under 120 characters"),
    body: z
      .string()
      .trim()
      .min(1, "Message is required")
      .max(1000, "Keep the message under 1000 characters"),
    link: z
      .string()
      .trim()
      .max(500)
      .regex(INTERNAL_LINK_PATTERN, "Use an internal path, e.g. /blog")
      .or(z.literal("").transform(() => undefined))
      .optional(),
    audience: z.enum(["all", "selected"]),
    userIds: z.array(z.string().uuid()).max(MAX_NOTIFICATION_RECIPIENTS, {
      message: `At most ${MAX_NOTIFICATION_RECIPIENTS} recipients per send`,
    }),
  })
  .superRefine((value, ctx) => {
    if (value.audience === "selected" && value.userIds.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pick at least one user",
        path: ["userIds"],
      });
    }
  });

export const listMyNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(50).default(15),
  /** Id of the last row already shown; the next page starts below it. */
  cursor: z.string().uuid().optional(),
  // Query strings are text: only the literal "true" enables the filter.
  unread: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export const listSentNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().max(255).optional(),
});

export const markNotificationReadSchema = z.object({
  kind: z.enum(["personal", "broadcast"]),
  id: z.string().uuid(),
});

export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;
/** Pre-transform shape (link may be "") — the form's field values. */
export type SendNotificationFormValues = z.input<typeof sendNotificationSchema>;
export type ListMyNotificationsQuery = z.infer<
  typeof listMyNotificationsQuerySchema
>;
export type ListSentNotificationsQuery = z.infer<
  typeof listSentNotificationsQuerySchema
>;
export type MarkNotificationReadInput = z.infer<
  typeof markNotificationReadSchema
>;
