"use server";

import { requireAdmin } from "@/server/auth/admin";
import {
  deleteContactMessage,
  getContactMessageById,
  setContactMessageStatus,
} from "@/services/contact";
import {
  updateContactMessageStatusSchema,
  type UpdateContactMessageStatusInput,
} from "@/validations/contact";

export interface AdminContactActionState {
  error?: string;
  success?: string;
}

export async function adminUpdateContactStatus(
  input: UpdateContactMessageStatusInput,
): Promise<AdminContactActionState> {
  await requireAdmin();

  const parsed = updateContactMessageStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const message = await getContactMessageById(parsed.data.id);
  if (!message) return { error: "Message not found" };

  await setContactMessageStatus(parsed.data.id, parsed.data.status);
  return { success: `Marked as ${parsed.data.status}` };
}

export async function adminDeleteContactMessage(
  id: string,
): Promise<AdminContactActionState> {
  await requireAdmin();

  const message = await getContactMessageById(id);
  if (!message) return { error: "Message not found" };

  await deleteContactMessage(id);
  return { success: "Message deleted" };
}
