import { env } from "@/lib/env";

/**
 * Tiny dependency-free structured logger. **Server-only** (reads server env).
 * - dev: pretty, colorless `[time] LEVEL message <meta>` lines, all levels.
 * - prod: one JSON object per line (for log aggregators), `info`+ only.
 * `Error` meta is serialized to `{ name, message, stack }`. Prefer this over
 * `console.*` so output stays consistent and greppable.
 */

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const MIN_WEIGHT =
  env.NODE_ENV === "production" ? LEVEL_WEIGHT.info : LEVEL_WEIGHT.debug;

function serializeMeta(meta: unknown) {
  if (meta instanceof Error) {
    return { name: meta.name, message: meta.message, stack: meta.stack };
  }
  return meta;
}

function emit(level: LogLevel, message: string, meta?: unknown) {
  if (LEVEL_WEIGHT[level] < MIN_WEIGHT) return;

  const time = new Date().toISOString();
  const payload = meta === undefined ? undefined : serializeMeta(meta);

  if (env.NODE_ENV === "production") {
    const line = JSON.stringify({
      level,
      time,
      message,
      ...(payload !== undefined ? { meta: payload } : {}),
    });
    (level === "error" ? console.error : console.log)(line);
    return;
  }

  const consoleFn =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : level === "debug"
          ? console.debug
          : console.log;
  consoleFn(
    `[${time}] ${level.toUpperCase().padEnd(5)} ${message}`,
    payload ?? "",
  );
}

export const logger = {
  debug: (message: string, meta?: unknown) => emit("debug", message, meta),
  info: (message: string, meta?: unknown) => emit("info", message, meta),
  warn: (message: string, meta?: unknown) => emit("warn", message, meta),
  error: (message: string, meta?: unknown) => emit("error", message, meta),
};
