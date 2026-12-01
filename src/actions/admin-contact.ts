"use server";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { adminActor, audit } from "@/server/audit";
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
  const admin = await requireAdmin();
  if (!can(admin, "messages.manage")) return { error: PERMISSION_DENIED };

  const parsed = updateContactMessageStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const message = await getContactMessageById(parsed.data.id);
  if (!message) return { error: "Message not found" };

  await setContactMessageStatus(parsed.data.id, parsed.data.status);
  if (message.status !== parsed.data.status) {
    await audit({
      action: "message.status_change",
      actor: adminActor(admin),
      target: { type: "message", id: message.id, label: message.subject },
      metadata: { from: message.status, to: parsed.data.status },
    });
  }
  return { success: `Marked as ${parsed.data.status}` };
}

export async function adminDeleteContactMessage(
  id: string,
): Promise<AdminContactActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "messages.manage")) return { error: PERMISSION_DENIED };

  const message = await getContactMessageById(id);
  if (!message) return { error: "Message not found" };

  await deleteContactMessage(id);
  await audit({
    action: "message.delete",
    actor: adminActor(admin),
    target: { type: "message", id, label: message.subject },
    metadata: { from: message.email },
  });
  return { success: "Message deleted" };
}
