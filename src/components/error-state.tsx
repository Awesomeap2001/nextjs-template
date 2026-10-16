"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcwIcon } from "lucide-react";

import { ROUTES } from "@/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type ErrorBoundaryProps = {
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

/** Shared body for every `error.tsx` — the caller decides what chrome surrounds it. */
export function ErrorState({
  error,
  onRetry,
  homeHref = ROUTES.home,
  homeLabel = "Back to home",
  className,
}: {
  error: ErrorBoundaryProps["error"];
  onRetry: () => void;
  homeHref?: string;
  homeLabel?: string;
  className?: string;
}) {
  useEffect(() => {
    // Server errors are already logged by Next under this digest; client render errors aren't logged anywhere else.
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      className={cn(
        "flex min-h-[60vh] items-center justify-center px-4 py-24",
        className,
      )}
    >
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <p className="text-destructive text-7xl font-extrabold tracking-tight sm:text-8xl">
          500
        </p>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="text-muted-foreground">
            An unexpected error occurred. Try again — if it keeps happening,
            contact support with the error ID below.
          </p>
          {/* Prod server errors arrive with a generic message; only dev shows the real one. */}
          {process.env.NODE_ENV === "development" && (
            <p className="bg-muted mt-2 rounded-md px-3 py-2 text-left font-mono text-xs break-words">
              {error.message}
            </p>
          )}
          {error.digest && (
            <p className="text-muted-foreground text-xs">
              Error ID:{" "}
              <code className="text-foreground font-mono select-all">
                {error.digest}
              </code>
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={onRetry}>
            <RotateCcwIcon />
            Try again
          </Button>
          <Button asChild variant="outline">
            <Link href={homeHref}>{homeLabel}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
