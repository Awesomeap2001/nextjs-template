import { addDays, format, formatDistanceToNow, parseISO } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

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

/** A picked calendar day as `yyyy-MM-dd` — the picker's local day, deliberately not timezone-shifted. */
export function toCalendarDay(date: Date) {
  return format(date, "yyyy-MM-dd");
}

/**
 * UTC instants bounding calendar day `yyyy-MM-dd` in the app timezone, for
 * date-range filters: `[start, end)`. Computed per day (not +24h) so DST days
 * get their real 23/25 hours.
 */
export function appDayBounds(day: string) {
  const next = format(addDays(parseISO(day), 1), "yyyy-MM-dd");
  return {
    start: fromZonedTime(`${day}T00:00:00`, APP_TIMEZONE),
    end: fromZonedTime(`${next}T00:00:00`, APP_TIMEZONE),
  };
}

/** Relative time ("3 hours ago") — timezone-agnostic, so no APP_TIMEZONE shift. */
export function formatTimeAgo(value: unknown) {
  const date = toDate(value);
  if (!date) return "—";
  return formatDistanceToNow(date, { addSuffix: true });
}
