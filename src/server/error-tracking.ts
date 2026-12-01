import { createHash } from "node:crypto";

import { logger } from "@/lib/logger";
import { recordErrorOccurrence } from "@/services/errors";

export interface ErrorContext {
  source: "route" | "render" | "action" | "proxy" | "api";
  method?: string;
  path?: string;
  digest?: string;
  metadata?: Record<string, unknown>;
}

const MAX_MESSAGE = 2000;
const MAX_STACK = 10_000;
const EVENT_SAMPLE_MS = 10_000;

// Per-process: an error storm still bumps the group count on every hit but
// stores at most one full event per fingerprint every 10s.
const lastEventAt = new Map<string, number>();

function normalize(text: string) {
  return text
    .replace(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
      "<uuid>",
    )
    .replace(/\b[0-9a-f]{8,}\b/gi, "<hex>")
    .replace(/\d+/g, "<n>");
}

// Line/column numbers and bundle chunk hashes change every build; drop them
// so the same bug keeps its group across deploys.
function topFrame(stack: string | undefined) {
  const frame = stack
    ?.split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("at "));
  return frame ? normalize(frame.replace(/:\d+:\d+\)?$/, "")) : "";
}

function fingerprintOf(name: string, message: string, stack?: string) {
  return createHash("sha256")
    .update(`${name}\n${normalize(message)}\n${topFrame(stack)}`)
    .digest("hex");
}

function shouldStoreEvent(fingerprint: string) {
  const now = Date.now();
  const last = lastEventAt.get(fingerprint);
  if (last && now - last < EVENT_SAMPLE_MS) return false;
  if (lastEventAt.size > 1000) lastEventAt.clear();
  lastEventAt.set(fingerprint, now);
  return true;
}

/** Best-effort: never throws, so a broken DB can't turn one error into two. */
export async function captureError(error: unknown, context: ErrorContext) {
  try {
    const err =
      error instanceof Error
        ? error
        : new Error(typeof error === "string" ? error : JSON.stringify(error));
    const name = (err.name || "Error").slice(0, 255);
    const message = (err.message || "(no message)").slice(0, MAX_MESSAGE);
    const fingerprint = fingerprintOf(name, message, err.stack);
    // Query strings can carry reset/verification tokens.
    const path = context.path?.split("?")[0]?.slice(0, 500) ?? null;

    await recordErrorOccurrence(
      {
        fingerprint,
        name,
        message,
        stack: err.stack?.slice(0, MAX_STACK) ?? null,
        source: context.source,
        digest: context.digest?.slice(0, 64) ?? null,
        method: context.method?.slice(0, 10) ?? null,
        path,
        metadata: context.metadata ?? null,
      },
      shouldStoreEvent(fingerprint),
    );
  } catch (trackingError) {
    logger.error("Error tracking failed", trackingError);
  }
}
