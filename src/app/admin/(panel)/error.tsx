"use client";

import { ROUTES } from "@/constants";
import { ErrorState, type ErrorBoundaryProps } from "@/components/error-state";

// Renders inside the panel layout, so the sidebar stays usable to navigate away.
export default function AdminError({
  error,
  unstable_retry,
}: ErrorBoundaryProps) {
  return (
    <ErrorState
      error={error}
      onRetry={unstable_retry}
      homeHref={ROUTES.admin}
      homeLabel="Back to dashboard"
      className="min-h-0 flex-1"
    />
  );
}
