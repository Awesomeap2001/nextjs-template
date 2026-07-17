"use server";

import { logger } from "@/lib/logger";
import { auth } from "@/server/auth";
import { allowAuthAttempt, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { createContactMessage } from "@/services/contact";
import {
  contactMessageSchema,
  type ContactMessageInput,
} from "@/validations/contact";

export interface ContactActionState {
  error?: string;
  success?: string;
}

export async function submitContactMessage(
  input: ContactMessageInput,
): Promise<ContactActionState> {
  const parsed = contactMessageSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  // Public, unauthenticated endpoint — prime spam target.
  if (!(await allowAuthAttempt("contact", parsed.data.email))) {
    return { error: RATE_LIMIT_MESSAGE };
  }

  // Attach the account when signed in; fields stay editable either way.
  const session = await auth();
  const row = await createContactMessage({
    ...parsed.data,
    userId: session?.user?.id,
  });

  logger.info("Contact message received", { messageId: row?.id });
  return {
    success: "Thanks for reaching out! We'll get back to you soon.",
  };
}
