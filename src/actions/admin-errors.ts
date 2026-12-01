"use server";

import { z } from "zod";

import { can, PERMISSION_DENIED } from "@/constants/rbac";
import { adminActor, audit } from "@/server/audit";
import { requireAdmin } from "@/server/auth/admin";
import { deleteErrorGroup, setErrorGroupsStatus } from "@/services/errors";
import {
  setErrorStatusSchema,
  type SetErrorStatusInput,
} from "@/validations/errors";

export interface AdminErrorActionState {
  error?: string;
  success?: string;
}

const STATUS_ACTION = {
  resolved: "error.resolve",
  ignored: "error.ignore",
  open: "error.reopen",
} as const;

const STATUS_VERB = {
  resolved: "resolved",
  ignored: "ignored",
  open: "reopened",
} as const;

export async function adminSetErrorStatus(
  input: SetErrorStatusInput,
): Promise<AdminErrorActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "errors.manage")) return { error: PERMISSION_DENIED };

  const parsed = setErrorStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { ids, status } = parsed.data;
  const updated = await setErrorGroupsStatus(ids, status, admin.id);
  for (const row of updated) {
    await audit({
      action: STATUS_ACTION[status],
      actor: adminActor(admin),
      target: { type: "error", id: row.id, label: row.message.slice(0, 255) },
    });
  }

  const n = updated.length;
  return {
    success: `${n} ${n === 1 ? "error" : "errors"} ${STATUS_VERB[status]}`,
  };
}

export async function adminDeleteErrorGroup(
  id: string,
): Promise<AdminErrorActionState> {
  const admin = await requireAdmin();
  if (!can(admin, "errors.manage")) return { error: PERMISSION_DENIED };
  if (!z.string().uuid().safeParse(id).success) {
    return { error: "Error not found" };
  }

  const row = await deleteErrorGroup(id);
  if (!row) return { error: "Error not found" };

  await audit({
    action: "error.delete",
    actor: adminActor(admin),
    target: { type: "error", id: row.id, label: row.message.slice(0, 255) },
  });
  return { success: "Error deleted" };
}
