import { z } from "zod";

/** Public contact form. */
export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(255),
  email: z.string().email("Enter a valid email"),
  subject: z.string().trim().min(1, "Subject is required").max(255),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(5000, "Message is too long"),
});

export const contactStatusSchema = z.enum(["new", "read", "resolved"]);

/** Query params for the admin messages listing (`GET /api/admin/messages`). */
export const listContactMessagesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  sort: z.enum(["name", "email", "subject", "status", "createdAt"]).nullish(),
  direction: z.enum(["asc", "desc"]).nullish(),
  search: z.string().trim().max(255).optional(),
  status: contactStatusSchema.nullish(),
});

export const updateContactMessageStatusSchema = z.object({
  id: z.string().uuid(),
  status: contactStatusSchema,
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
export type ContactStatus = z.infer<typeof contactStatusSchema>;
export type ListContactMessagesQuery = z.infer<
  typeof listContactMessagesQuerySchema
>;
export type UpdateContactMessageStatusInput = z.infer<
  typeof updateContactMessageStatusSchema
>;
