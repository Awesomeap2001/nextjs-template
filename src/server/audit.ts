import { headers } from "next/headers";
import { after } from "next/server";

import { type AuditAction, type AuditTargetType } from "@/constants/audit";
import { logger } from "@/lib/logger";
import { type AdminTokenPayload } from "@/server/auth/admin-token";
import { getClientIp } from "@/server/rate-limit";
import { insertAuditLog, type NewAuditLog } from "@/services/audit";

export type AuditActor =
  | { type: "admin"; id: string; label: string | null }
  | {
      type: "user";
      id: string;
      label: string | null;
      impersonatedBy?: string | null;
    }
  | { type: "anonymous"; label?: string | null }
  | { type: "system" };

export type AuditTarget = {
  type: AuditTargetType;
  id: string;
  label?: string | null;
};

export type AuditEntry = {
  action: AuditAction;
  actor: AuditActor;
  target?: AuditTarget;
  metadata?: Record<string, unknown>;
};

export const adminActor = (
  admin: Pick<AdminTokenPayload, "id" | "email">,
): AuditActor => ({
  type: "admin",
  id: admin.id,
  label: admin.email,
});

export const userActor = (user: {
  id: string;
  email?: string | null;
  impersonatedBy?: string | null;
}): AuditActor => ({
  type: "user",
  id: user.id,
  label: user.email ?? null,
  impersonatedBy: user.impersonatedBy,
});

/** Unauthenticated caller; `label` is the email they tried, if any. */
export const anonymousActor = (email?: string | null): AuditActor => ({
  type: "anonymous",
  label: email ?? null,
});

/**
 * `{ field: { from, to } }` for the keys whose values differ. Pass only
 * non-sensitive fields — record a flag (e.g. `passwordSet: true`) for secrets.
 */
export function diffFields<T extends Record<string, unknown>>(
  before: T,
  next: Partial<T>,
  keys: (keyof T & string)[],
) {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const key of keys) {
    if (!(key in next)) continue;
    const from = before[key] ?? null;
    const to = next[key] ?? null;
    if (String(from) !== String(to)) changes[key] = { from, to };
  }
  return changes;
}

async function requestContext() {
  try {
    const h = await headers();
    const ip = await getClientIp();
    return {
      ip: ip === "unknown" ? null : ip.slice(0, 64),
      userAgent: h.get("user-agent")?.slice(0, 512) ?? null,
    };
  } catch {
    // Outside a request (scripts, seeds) — nothing to read.
    return { ip: null, userAgent: null };
  }
}

/**
 * Record an audit entry. Best-effort by design: request data is read now, the
 * insert runs after the response via `after()`, and a failed write is logged
 * instead of failing the action that triggered it.
 */
export async function audit({ action, actor, target, metadata }: AuditEntry) {
  const { ip, userAgent } = await requestContext();
  const impersonatedBy = actor.type === "user" ? actor.impersonatedBy : null;

  const row: NewAuditLog = {
    action,
    actorType: actor.type,
    actorId: actor.type === "admin" || actor.type === "user" ? actor.id : null,
    actorLabel:
      actor.type === "system" ? null : (actor.label?.slice(0, 255) ?? null),
    targetType: target?.type ?? null,
    targetId: target?.id ?? null,
    targetLabel: target?.label?.slice(0, 255) ?? null,
    metadata: impersonatedBy
      ? { ...metadata, impersonatedBy }
      : (metadata ?? null),
    ip,
    userAgent,
  };

  const write = async () => {
    try {
      await insertAuditLog(row);
    } catch (err) {
      logger.error("Audit log write failed", {
        action,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  try {
    after(write);
  } catch {
    // `after` only exists inside a request; elsewhere write inline.
    await write();
  }
}
