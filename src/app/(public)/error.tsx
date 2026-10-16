"use client";

import { ErrorState, type ErrorBoundaryProps } from "@/components/error-state";

// Renders inside the (public) layout, so the site header/footer stay usable.
export default function PublicError({
  error,
  unstable_retry,
}: ErrorBoundaryProps) {
  return <ErrorState error={error} onRetry={unstable_retry} />;
}
