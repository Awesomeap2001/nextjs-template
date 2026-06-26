"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { type ReactNode } from "react";

import { getQueryClient } from "@/lib/query-client";

/**
 * Mounts the TanStack Query client for the whole app. Uses `getQueryClient()`
 * so the server makes a fresh client per request and the browser reuses one
 * singleton. Composed in `AppProviders`. The devtools render only in
 * development (the package excludes itself from production builds).
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
