"use client";

import "@/styles/globals.css";

import { ErrorState, type ErrorBoundaryProps } from "@/components/error-state";

// Last resort: replaces the root layout when it (or AppProviders) throws, so it
// brings its own <html>/<body> and can't rely on providers, theme or metadata.
export default function GlobalError({
  error,
  unstable_retry,
}: ErrorBoundaryProps) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground font-sans antialiased">
        <title>Something went wrong</title>
        <ErrorState
          error={error}
          onRetry={unstable_retry}
          className="min-h-dvh"
        />
      </body>
    </html>
  );
}
