import { formatDistanceToNow } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

import { env } from "@/lib/env";

export const APP_TIMEZONE = env.NEXT_PUBLIC_APP_TIMEZONE;

const DATE_TIME_FORMAT = "dd MMM yyyy, hh:mm a";

function toDate(value: unknown) {
  const date =
    value instanceof Date
      ? value
      : typeof value === "string" || typeof value === "number"
        ? new Date(value)
        : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

/**
 * All user-facing dates go through here so every viewer sees the same
 * wall-clock time (NEXT_PUBLIC_APP_TIMEZONE), not their browser's.
 */
export function formatDateTime(
  value: unknown,
  pattern: string = DATE_TIME_FORMAT,
) {
  const date = toDate(value);
  if (!date) return "—";
  return formatInTimeZone(date, APP_TIMEZONE, pattern);
}

/** Relative time ("3 hours ago") — timezone-agnostic, so no APP_TIMEZONE shift. */
export function formatTimeAgo(value: unknown) {
  const date = toDate(value);
  if (!date) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
}
