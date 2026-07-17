import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";

import { db } from "@/server/db";
import { contactMessages } from "@/server/db/schema";

const SORTABLE_CONTACT_COLUMNS = {
  name: contactMessages.name,
  email: contactMessages.email,
  subject: contactMessages.subject,
  status: contactMessages.status,
  createdAt: contactMessages.createdAt,
} as const;

export type ContactSortColumn = keyof typeof SORTABLE_CONTACT_COLUMNS;

export interface ListContactMessagesParams {
  page: number;
  pageSize: number;
  sort?: ContactSortColumn | null;
  direction?: "asc" | "desc" | null;
  search?: string;
  status?: string | null;
}

/** Paginated contact-message listing for the admin panel. */
export async function listContactMessages(params: ListContactMessagesParams) {
  const { page, pageSize, sort, direction, search, status } = params;

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(contactMessages.name, `%${search}%`),
        ilike(contactMessages.email, `%${search}%`),
        ilike(contactMessages.subject, `%${search}%`),
      )!,
    );
  }
  if (status) conditions.push(eq(contactMessages.status, status));
  const where = conditions.length ? and(...conditions) : undefined;

  const sortColumn = sort ? SORTABLE_CONTACT_COLUMNS[sort] : null;
  const orderBy =
    sortColumn && direction
      ? direction === "asc"
        ? asc(sortColumn)
        : desc(sortColumn)
      : desc(contactMessages.id);

  const [rows, totals] = await Promise.all([
    db
      .select()
      .from(contactMessages)
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(contactMessages).where(where),
  ]);

  return { rows, totalCount: totals[0]?.value ?? 0 };
}

export async function createContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  userId?: string | null;
}) {
  const [row] = await db
    .insert(contactMessages)
    .values({
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      userId: input.userId ?? null,
    })
    .returning({ id: contactMessages.id });

  return row;
}

export function getContactMessageById(id: string) {
  return db.query.contactMessages.findFirst({
    where: eq(contactMessages.id, id),
  });
}

export async function setContactMessageStatus(id: string, status: string) {
  await db
    .update(contactMessages)
    .set({ status })
    .where(eq(contactMessages.id, id));
}

export async function deleteContactMessage(id: string) {
  await db.delete(contactMessages).where(eq(contactMessages.id, id));
}
