"use client";

import { ErrorState, type ErrorBoundaryProps } from "@/components/error-state";

// Catches what the group boundaries can't: a crashing group layout itself (e.g. the
// site shell's settings query when the DB is down) and the admin auth pages.
// No shell here on purpose — the shell may be what failed.
export default function RootError({
  error,
  unstable_retry,
}: ErrorBoundaryProps) {
  return (
    <ErrorState error={error} onRetry={unstable_retry} className="min-h-dvh" />
  );
}
