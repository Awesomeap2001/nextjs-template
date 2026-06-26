import {
  defaultShouldDehydrateQuery,
  isServer,
  QueryClient,
} from "@tanstack/react-query";

/**
 * Factory for a fresh QueryClient. On the server we want a NEW client per
 * request (never share cache between users); in the browser we reuse one
 * singleton so navigation keeps the cache warm.
 *
 * @see https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Avoid refetching immediately on the client after SSR hydration.
        staleTime: 60 * 1000,
      },
      dehydrate: {
        // Also dehydrate pending queries so streamed SSR works.
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (isServer) {
    // Server: always a brand-new client per request.
    return makeQueryClient();
  }
  // Browser: lazily create once and reuse across renders/navigations.
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
